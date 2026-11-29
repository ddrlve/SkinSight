"""SkinSight demo app: one selected skin area in, dominant visible problem, Grad-CAM and care tips out.
A second tab checks a pasted ingredient list against the sourced table in knowledge_base.json.

Run from the repository root:  streamlit run app/streamlit_app.py
"""
import difflib
import json
import os
import re
import time
from pathlib import Path

import cv2
import keras
import numpy as np
import streamlit as st
import tensorflow as tf
from PIL import Image, ImageOps, UnidentifiedImageError
from streamlit_cropper import st_cropper

# ---------------- config ----------------
APP_DIR = Path(__file__).parent
MODEL_PATH = Path(os.environ.get("SKINSIGHT_MODEL", APP_DIR / "models" / "E1_float32.keras"))
KB = json.loads((APP_DIR / "knowledge_base.json").read_text(encoding="utf-8"))

CFG = {
    "classes": ["acne", "blackheads_pores", "dark_spots", "wrinkles"],  # urutan sama dengan training
    "crop_size": 256,        # ukuran crop di 02_data
    "unsure_below": 0.70,    # validation: accuracy turun ke 0.67 di bawah confidence ini
    "reject_below_px": 96,   # area lebih kecil dari ini ditolak
    "warn_below_px": 160,    # probe 04: resolusi rendah menurunkan macro-F1
    "blur_threshold": 15.0,  # variance of Laplacian, hanya peringatan
    "min_skin_share": 0.20,  # porsi piksel mirip kulit, hanya peringatan
    "preview_px": 340,       # lebar maksimal gambar di cropper (muat di layar ponsel)
    "face_share": 0.50,      # wajah selebar ini dari area = foto wajah utuh, hanya peringatan
    "typo_cutoff": 0.85,     # kemiripan minimal untuk menebak salah ketik ("parfume" -> "parfum")
}


# ---------------- model ----------------
@st.cache_resource(show_spinner=False)
def load_model(path: str) -> keras.Model:
    """Muat model .keras sekali saja."""
    return keras.models.load_model(path, compile=False)


def prepare(area: Image.Image) -> np.ndarray:
    """Area pilihan user menjadi array uint8 (256, 256, 3), sama seperti crop di 02_data."""
    return np.asarray(area.convert("RGB").resize((CFG["crop_size"],) * 2, Image.LANCZOS))


def to_input(model: keras.Model, image: np.ndarray) -> tf.Tensor:
    """Resize persis seperti 03_train: resize, uint8, float32. Return (1, H, W, 3)."""
    resized = tf.cast(tf.image.resize(image[None], model.input_shape[1:3]), tf.uint8)
    return tf.cast(resized, tf.float32)


@st.cache_resource(show_spinner=False)
def gradcam_function(_model: keras.Model, path: str):
    """Bangun sekali fungsi TensorFlow yang menghitung probabilitas dan Grad-CAM (path = kunci cache)."""
    backbone = next(layer for layer in _model.layers if isinstance(layer, keras.Model))
    conv_name = [layer.name for layer in backbone.layers if len(layer.output.shape) == 4][-1]
    features = keras.Model(backbone.inputs, [backbone.get_layer(conv_name).output, backbone.output])
    head = _model.get_layer("problem")

    @tf.function
    def run(x: tf.Tensor) -> tuple[tf.Tensor, tf.Tensor]:
        """x: (1, H, W, 3). Return probabilitas (4,) dan heatmap (h, w) untuk kelas teratas."""
        with tf.GradientTape() as tape:
            conv, pooled = features(x, training=False)
            probs = head(pooled)
            score = tf.reduce_max(probs, axis=1)
        grads = tape.gradient(score, conv)
        cam = tf.nn.relu(tf.reduce_sum(tf.reduce_mean(grads, axis=(1, 2), keepdims=True) * conv, axis=-1))
        return probs[0], cam[0] / (tf.reduce_max(cam) + 1e-8)

    run(tf.zeros((1, *_model.input_shape[1:])))   # pemanasan, supaya analisis pertama tidak lambat
    return run


def predict_with_gradcam(model: keras.Model, image: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Return probabilitas (4,) dan heatmap Grad-CAM (256, 256) bernilai 0..1 untuk kelas teratas."""
    probs, cam = gradcam_function(model, str(MODEL_PATH))(to_input(model, image))
    cam = tf.image.resize(cam[..., None], image.shape[:2])[..., 0]
    return probs.numpy(), cam.numpy()


def overlay(image: np.ndarray, cam: np.ndarray, alpha: float = 0.4) -> np.ndarray:
    """Tempel heatmap berwarna di atas gambar."""
    heat = cv2.cvtColor(cv2.applyColorMap(np.uint8(255 * cam), cv2.COLORMAP_JET), cv2.COLOR_BGR2RGB)
    return np.uint8((1 - alpha) * image + alpha * heat)


# ---------------- photo checks ----------------
def is_blurry(image: np.ndarray) -> bool:
    """Foto buram punya sedikit tepi tajam (variance of Laplacian rendah)."""
    gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
    return float(cv2.Laplacian(gray, cv2.CV_64F).var()) < CFG["blur_threshold"]


def skin_share(image: np.ndarray) -> float:
    """Porsi piksel yang warnanya mirip kulit (ruang warna YCrCb). Perkiraan kasar."""
    ycc = cv2.cvtColor(image, cv2.COLOR_RGB2YCrCb)
    mask = cv2.inRange(ycc, (0, 133, 77), (255, 180, 135))
    return float(mask.mean() / 255)


def is_whole_face(image: np.ndarray) -> bool:
    """True kalau area berisi satu wajah penuh (Haar). Di notebook 04, wajah utuh hampir setara tebak acak."""
    cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    smallest = int(CFG["face_share"] * image.shape[1])
    gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
    return len(cascade.detectMultiScale(gray, 1.1, 5, minSize=(smallest, smallest))) > 0


def skin_type(tzone: str, cheek: str) -> str:
    """Tipe kulit dari dua jawaban ('shiny', 'normal', 'dry')."""
    if tzone == "shiny":
        return "oily" if cheek == "shiny" else "combination"
    if cheek == "shiny":
        return "oily"
    if "dry" in (tzone, cheek):
        return "dry"
    return "normal"


# ---------------- ingredient check (aturan pencocokan nama, bukan model) ----------------
def split_list(text: str) -> list[str]:
    """Pecah teks label produk menjadi daftar bahan. Koma di antara angka (1,2-Hexanediol) tidak dipecah."""
    text = re.sub(r"^\s*(ingredients|komposisi|composition)\s*:", "", text, flags=re.IGNORECASE)
    parts = re.split(r"(?<!\d),|,(?!\d)|[;\n•]", text)
    return [part.strip(" .") for part in parts if part.strip(" .")]


def names_in(part: str) -> set[str]:
    """Nama yang bisa dicocokkan dari satu bahan: 'Parfum (Fragrance) 1%' menjadi {'parfum', 'fragrance'}."""
    text = re.sub(r"\d+([.,]\d+)?\s*%", " ", part.lower())
    names = (" ".join(name.split()).strip(" .*:-") for name in re.split(r"[()\[\]/]", text))
    return {name for name in names if name}


def known_names(ingredient: dict) -> list[str]:
    """Nama INCI ditambah alias (bahasa Indonesia, sebutan umum, salah ketik yang sering muncul)."""
    return ingredient["match"] + ingredient.get("alias", [])


def matches(names: set[str], ingredient: dict) -> bool:
    """True kalau salah satu nama sama persis dengan nama di tabel (atau diawali nama itu, untuk keluarga ceramide)."""
    for known in known_names(ingredient):
        if known in names:
            return True
        if ingredient.get("prefix") and any(name.startswith(known + " ") for name in names):
            return True
    return False


def closest(names: set[str], table: list[dict]) -> dict | None:
    """Untuk salah ketik: bahan tabel dengan nama paling mirip (minimal 85% mirip, nama minimal 5 huruf)."""
    lookup = {known: entry for entry in table for known in known_names(entry)}
    for name in sorted(names, key=len, reverse=True):
        if len(name) >= 5:
            hit = difflib.get_close_matches(name, list(lookup), n=1, cutoff=CFG["typo_cutoff"])
            if hit:
                return lookup[hit[0]]
    return None


def check_ingredients(text: str, table: list[dict]) -> dict:
    """Cocokkan tiap bahan di label. Return bahan yang ditemukan, tebakan salah ketik, dan yang tidak dikenali."""
    found, guessed, unknown = [], {}, []
    parts = split_list(text)
    for part in parts:
        names = names_in(part)
        hits = [entry for entry in table if matches(names, entry)]
        if not hits and (guess := closest(names, table)):
            guessed[part], hits = guess["name"]["en"], [guess]
        if not hits:
            unknown.append(part)
        found += [entry for entry in hits if entry not in found]
    return {"found": found, "guessed": guessed, "unknown": unknown, "total": len(parts)}


# ---------------- UI ----------------
STYLE = """
<style>
/* font hanya untuk teks, supaya font ikon Streamlit tidak tertimpa */
.stApp, .stApp p, .stApp li, .stApp label, .stApp h1, .stApp h2, .stApp h3, .stApp button p {
  font-family: ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", sans-serif;
}
.block-container { max-width: 760px; padding-top: 2.5rem; }
h1 { letter-spacing: -0.03em; line-height: 1.1; }
h3 { letter-spacing: -0.01em; margin-top: 1.2rem; }
.stButton > button { border-radius: 14px; min-height: 3rem; font-weight: 600; transition: transform 100ms ease-out; }
.stButton > button:active { transform: scale(0.97); }
[data-testid="stVerticalBlockBorderWrapper"] { border-radius: 18px; }
@media (prefers-reduced-motion: reduce) { .stButton > button { transition: none; } .stButton > button:active { transform: none; } }
</style>
"""


def t(key: str, **values) -> str:
    """Teks antarmuka sesuai bahasa yang dipilih."""
    return KB["ui"][key][st.session_state.lang].format(**values)


def tr(entry: dict):
    """Ambil versi bahasa dari satu entri knowledge base."""
    return entry[st.session_state.lang]


def header() -> None:
    """Judul, pilihan bahasa, dan disclaimer."""
    left, right = st.columns([3, 1], vertical_alignment="bottom")
    left.title("SkinSight")
    choice = right.segmented_control("Language", ["id", "en"], default="id", format_func=str.upper,
                                     label_visibility="collapsed", key="lang_choice")
    st.session_state.lang = choice or "id"
    st.markdown(f"**{t('tagline')}**")
    st.caption(t("disclaimer"))


def bullets(items: list[str]) -> None:
    """Daftar berpoin."""
    st.markdown("".join(f"\n- {item}" for item in items))


def detect_section() -> None:
    """Empat masalah yang dikenali model, dan batasnya."""
    with st.expander(t("detect_title")):
        columns = st.columns(2) + st.columns(2)
        for column, key in zip(columns, CFG["classes"]):
            problem = KB["problems"][key]
            column.markdown(f"**{tr(problem['name'])}**")
            column.caption(tr(problem["signs"])[0])
        st.caption(t("detect_not"))


def photo_step() -> Image.Image | None:
    """Ambil foto dari upload atau kamera, orientasi EXIF diperbaiki."""
    st.subheader(t("step_photo"))
    st.caption(t("photo_tips"))
    upload_tab, camera_tab = st.tabs([t("upload"), t("camera")])
    uploaded = upload_tab.file_uploader(t("upload_label"), type=["jpg", "jpeg", "png"])
    with camera_tab:
        shot = st.camera_input(t("camera_label")) if st.toggle(t("camera"), key="use_camera") else None
    source = shot or uploaded
    if source is None:
        return None
    try:
        return ImageOps.exif_transpose(Image.open(source)).convert("RGB")
    except (UnidentifiedImageError, OSError):
        st.error(t("bad_file"))
        return None


def crop_step(photo: Image.Image) -> tuple[np.ndarray | None, Image.Image]:
    """Kotak crop persegi. Return (area siap dianalisis atau None, area asli)."""
    st.subheader(t("step_crop"))
    st.caption(t("crop_help"))
    preview = photo.copy()
    preview.thumbnail((CFG["preview_px"], CFG["preview_px"]))
    left, right = st.columns([3, 2])
    with left:
        box = st_cropper(preview, realtime_update=True, aspect_ratio=(1, 1), box_color="#F29A7E",
                         return_type="box", should_resize_image=False)
    scale = photo.width / preview.width
    x, y = max(0, int(box["left"] * scale)), max(0, int(box["top"] * scale))
    side = max(1, min(int(box["width"] * scale), int(box["height"] * scale), photo.width - x, photo.height - y))
    area = photo.crop((x, y, x + side, y + side))
    image = prepare(area)
    right.image(image, caption=t("preview"), width="stretch")
    if side < CFG["reject_below_px"]:
        right.error(t("too_small", px=side, min=CFG["reject_below_px"]))
        return None, area
    if side < CFG["warn_below_px"]:
        right.warning(t("low_res", px=side))
    if is_whole_face(image):
        right.warning(t("whole_face"))
    if is_blurry(image):
        right.warning(t("blurry"))
    if skin_share(image) < CFG["min_skin_share"]:
        right.warning(t("not_skin"))
    return image, area


def type_step() -> tuple[str | None, bool]:
    """Kuesioner tipe kulit. Return (tipe atau None kalau belum lengkap, sensitif)."""
    st.subheader(t("step_type"))
    st.caption(t("type_help"))
    answers = ["shiny", "normal", "dry"]
    label = lambda a: t(f"a_{a}")
    tzone = st.radio(t("q_tzone"), answers, index=None, format_func=label, horizontal=True, key="q_tzone")
    cheek = st.radio(t("q_cheek"), answers, index=None, format_func=label, horizontal=True, key="q_cheek")
    sensitive = st.checkbox(t("q_sensitive"))
    return (skin_type(tzone, cheek) if tzone and cheek else None), sensitive


def show_prediction(probs: np.ndarray) -> None:
    """Kartu hasil: masalah teratas, keyakinan, dan skor keempat kelas."""
    order = np.argsort(probs)[::-1]
    names = [tr(KB["problems"][CFG["classes"][i]]["name"]) for i in order]
    with st.container(border=True):
        st.caption(t("dominant"))
        st.markdown(f"## {names[0]}")
        st.caption(f"{t('confidence')}: {probs[order[0]]:.0%}")
        if probs[order[0]] < CFG["unsure_below"]:
            st.warning(t("unsure", other=f"{names[1]} ({probs[order[1]]:.0%})"))
        st.markdown(f"**{t('all_scores')}**")
        for name, i in zip(names, order):
            st.progress(float(probs[i]), text=f"{name}: {probs[i]:.0%}")
        st.caption(f"{t('scores_note')} {t('always_one')}")


def show_guide(problem: dict) -> None:
    """Penjelasan masalah dalam empat tab: ciri, produk, kebiasaan, yang dihindari."""
    st.markdown(f"### {t('about')}")
    st.write(tr(problem["about"]))
    signs, products, habits, avoid = st.tabs([t("signs"), t("products"), t("habits"), t("avoid")])
    with signs:
        bullets(tr(problem["signs"]))
        st.markdown(f"**{t('causes')}**")
        bullets(tr(problem["causes"]))
    with products:
        bullets(tr(problem["products"]))
        st.caption(t("products_note"))
    with habits:
        bullets(tr(problem["care"]))
    with avoid:
        bullets(tr(problem["avoid"]))
    if "timeline" in problem:   # sumber untuk komedo tidak menyebut lama waktu
        st.markdown(f"**{t('timeline')}:** {tr(problem['timeline'])}")


def show_result(result: dict, kind: str, sensitive: bool) -> None:
    """Hasil satu area: prediksi, Grad-CAM, panduan, tipe kulit, dan sumber."""
    problem = KB["problems"][CFG["classes"][int(np.argmax(result["probs"]))]]
    st.subheader(t("result"))
    show_prediction(result["probs"])

    st.markdown(f"### {t('heatmap')}")
    left, right = st.columns(2)
    left.image(result["image"], caption=t("original"), width="stretch")
    right.image(overlay(result["image"], result["cam"]), caption="Grad-CAM", width="stretch")
    st.caption(t("heatmap_help"))

    show_guide(problem)
    info = KB["skin_types"][kind]
    st.info(f"**{t('your_type')}: {tr(info['name'])}.** {tr(info['tip'])}")
    if sensitive:
        st.info(tr(KB["sensitive_tip"]))
    st.warning(f"**{t('see_doctor')}.** {tr(problem['see_doctor'])}\n\n{tr(KB['general_warning'])}")
    with st.expander(t("sources")):
        for key in dict.fromkeys(problem["sources"] + KB["skin_type_sources"]):
            source = KB["sources"][key]
            st.markdown(f"- [{source['title']}]({source['url']})")
    st.caption(t("time", ms=result["ms"]))


def history_section() -> None:
    """Daftar area yang sudah dicek di sesi ini (hanya di memori)."""
    items = st.session_state.get("history", [])
    if len(items) < 2:
        return
    st.markdown(f"### {t('history')}")
    for col, item in zip(st.columns(4) * (len(items) // 4 + 1), items):
        top = int(np.argmax(item["probs"]))
        col.image(item["image"], width="stretch")
        col.caption(f"{tr(KB['problems'][CFG['classes'][top]]['name'])} {item['probs'][top]:.0%}")
    if st.button(t("clear")):
        st.session_state.history, st.session_state.result = [], None
        st.rerun()


def label(entry: dict) -> str:
    """Nama bahan: INCI, ditambah nama Indonesia kalau berbeda."""
    en, local = entry["name"]["en"], tr(entry["name"])
    return en if local == en else f"{en} ({local})"


def ingredient_lines(entries: list[dict], key: str) -> None:
    """Daftar 'nama: keterangan' untuk bahan yang ditemukan."""
    bullets([f"**{label(entry)}**: {tr(entry[key])}" for entry in entries])


def show_ingredient_report(text: str, problem: str) -> None:
    """Hasil cek satu daftar ingredients untuk satu masalah."""
    report = check_ingredients(text, KB["ingredients"])
    found = report["found"]
    relevant = [entry for entry in found if problem in entry["helps"]]
    others = [entry for entry in found if entry not in relevant and "note" in entry]
    st.markdown(f"### {t('ing_match', problem=tr(KB['problems'][problem]['name']))}")
    if relevant:
        ingredient_lines(relevant, "note")
    else:
        st.info(t("ing_none"))
    if others:
        st.markdown(f"**{t('ing_other')}**")
        ingredient_lines(others, "note")
    cautions = [f"**{label(entry)}**: {tr(entry[key])}" for entry in found
                for key in ("pregnancy", "caution") if key in entry]
    strong = [entry["name"]["en"] for entry in found if entry.get("strong")]
    if len(strong) >= 2:
        cautions.append(t("ing_stack", names=", ".join(strong)))
    if cautions:
        st.warning(f"**{t('ing_caution')}**" + "".join(f"\n- {line}" for line in cautions))
    for typed, name in report["guessed"].items():
        st.caption(t("ing_guess", typed=typed, name=name))
    if report["unknown"]:
        st.caption(t("ing_unknown", names=", ".join(report["unknown"])))
    known = report["total"] - len(report["unknown"])
    st.caption(t("ing_limit", known=known, total=report["total"]))
    if found:
        with st.expander(t("sources")):
            for key in dict.fromkeys(key for entry in found for key in entry["sources"]):
                st.markdown(f"- [{KB['sources'][key]['title']}]({KB['sources'][key]['url']})")


def ingredient_section() -> None:
    """Tab cek ingredients: pilih masalah, tempel daftar, lihat yang relevan dan yang perlu diwaspadai."""
    st.caption(t("ing_help"))
    result = st.session_state.get("result")
    default = int(np.argmax(result["probs"])) if result else 0   # ikut hasil foto terakhir
    problem = st.selectbox(t("ing_problem"), CFG["classes"], index=default,
                           format_func=lambda key: tr(KB["problems"][key]["name"]))
    text = st.text_area(t("ing_input"), height=140, placeholder="Aqua, Glycerin, Salicylic Acid, Parfum")
    if st.button(t("ing_check"), width="stretch"):
        if text.strip():
            show_ingredient_report(text, problem)
        else:
            st.info(t("ing_empty"))


def photo_flow() -> None:
    """Tab analisis foto: foto, area, tipe kulit, hasil."""
    detect_section()
    photo = photo_step()
    if photo is None:
        return
    image, _ = crop_step(photo)
    kind, sensitive = type_step()
    if kind is None:
        st.caption(t("answer_first"))
    if st.button(t("analyze"), type="primary", width="stretch", disabled=image is None or kind is None):
        with st.spinner(t("analyzing")):
            model = load_model(str(MODEL_PATH))
            gradcam_function(model, str(MODEL_PATH))   # persiapan pertama tidak dihitung dalam waktu analisis
            start = time.perf_counter()
            probs, cam = predict_with_gradcam(model, image)
            ms = round(1000 * (time.perf_counter() - start))
        st.session_state.result = {"image": image, "probs": probs, "cam": cam, "ms": ms}
        st.session_state.history.append({"image": image, "probs": probs})
    if st.session_state.get("result") and kind:
        show_result(st.session_state.result, kind, sensitive)
    history_section()


def main() -> None:
    """Satu halaman dengan dua tab: analisis foto dan cek ingredients."""
    st.set_page_config(page_title="SkinSight", page_icon="🔍", layout="centered")
    st.markdown(STYLE, unsafe_allow_html=True)
    st.session_state.setdefault("lang", "id")
    st.session_state.setdefault("history", [])
    header()
    if not MODEL_PATH.exists():
        st.error(t("no_model", path=MODEL_PATH))
        st.stop()

    photo_tab, ingredient_tab = st.tabs([t("tab_photo"), t("tab_ingredients")])
    with photo_tab:
        photo_flow()
    with ingredient_tab:
        ingredient_section()

    with st.expander(t("limits_title")):
        st.write(t("limits"))


if __name__ == "__main__":
    main()
