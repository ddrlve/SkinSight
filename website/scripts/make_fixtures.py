"""Buat data pembanding dari Python (acuan) untuk tests/parity.test.mjs.

Jalankan dari root repo:  .venv/Scripts/python.exe website/scripts/make_fixtures.py
Hasil di website/tests/fixtures/ (di-gitignore, bisa berisi potongan gambar wajah dataset).
"""
import base64
import io
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, "app")
import streamlit_app as ui  # noqa: E402

OUT = Path("website/tests/fixtures")
OUT.mkdir(parents=True, exist_ok=True)


def sample_images(count: int = 40) -> list[np.ndarray]:
    """Potongan persegi berbagai ukuran dari figure notebook hasil run, plus derau acak."""
    rng, images = np.random.default_rng(7), []
    for notebook in sorted(Path("submission").glob("*.ipynb")):
        for cell in json.loads(notebook.read_text(encoding="utf-8"))["cells"]:
            for output in cell.get("outputs", []):
                if "image/png" not in output.get("data", {}):
                    continue
                png = base64.b64decode(output["data"]["image/png"])
                image = np.array(Image.open(io.BytesIO(png)).convert("RGB"))
                side = int(rng.integers(96, min(900, *image.shape[:2]) + 1))
                y, x = (int(rng.integers(0, image.shape[i] - side + 1)) for i in (0, 1))
                if image[y:y + side, x:x + side].std() > 25:
                    images.append(image[y:y + side, x:x + side])
    noise = [rng.integers(0, 255, (s, s, 3), dtype=np.uint8) for s in (96, 256, 700)]
    return images[:count - len(noise)] + noise


def image_fixtures() -> None:
    """Simpan piksel mentah tiap gambar dan hasil acuan dari app Python."""
    model = ui.load_model(str(ui.MODEL_PATH))
    cases = []
    for i, image in enumerate(sample_images()):
        prepared = ui.prepare(Image.fromarray(image))
        probs, cam = ui.predict_with_gradcam(model, prepared)
        (OUT / f"{i}.rgb").write_bytes(np.ascontiguousarray(image).tobytes())
        (OUT / f"{i}.cam").write_bytes(cam.astype(np.float32).tobytes())
        cases.append({"id": i, "side": int(image.shape[0]), "probs": probs.tolist(),
                      "sharpness": float(ui.cv2.Laplacian(ui.cv2.cvtColor(prepared, ui.cv2.COLOR_RGB2GRAY), ui.cv2.CV_64F).var()),
                      "skin": ui.skin_share(prepared)})
    (OUT / "images.json").write_text(json.dumps(cases))
    print(len(cases), "gambar")


def ingredient_fixtures() -> None:
    """Hasil cek ingredients dari Python untuk berbagai bentuk label."""
    table, inci = ui.KB["ingredients"], ui.load_inci(str(ui.APP_DIR / "inci.json"))
    labels = [
        "Aqua, Glycerin, Niacinamide, 1,2-Hexanediol, Centella Asiatica Extract, Cetyl Alcohol, Parfum (Fragrance)",
        "Ingredients: Water; Salicylic Acid 2%\nRetinol • Iron Oxides (CI 77491, CI 77492).",
        "air, pewangi, asam salisilat, alkohol, raksa, seramid",
        "Salicylik Acid, niacinamid, parfume, Retinal, Retinyl Palmitate, BHA, ha, xyzabc",
        "Acrylates/C10-30 Alkyl Acrylate Crosspolymer, Ceramide NP, Alcohol Denat., Sodium Hyaluronate",
        "benzoyl peroxid, adapalen, glycolik acid, kojic acid, azelaic  acid, ascorbyl glucoside", "",
        "Centella Asiatica Extract, Camellia Sinensis Leaf Extract, Aloe Barbadensis Extract, Snail Secretion Filtrate, Madecassoside",
    ]
    cases = []
    for text in labels:
        report = ui.check_ingredients(text, table, inci)
        cases.append({"text": text, "found": [e["name"]["en"] for e in report["found"]],
                      "guessed": list(map(list, report["guessed"].items())),
                      "similar": list(map(list, report["similar"].items())),
                      "listed": [[part, funcs] for part, funcs in report["listed"]],
                      "unknown": report["unknown"], "total": report["total"]})
    (OUT / "ingredients.json").write_text(json.dumps(cases, ensure_ascii=False), encoding="utf-8")
    print(len(cases), "label")


if __name__ == "__main__":
    image_fixtures()
    ingredient_fixtures()
