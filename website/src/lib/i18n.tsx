"use client";
// Teks dua bahasa. Isi medis dan sebagian besar teks diambil dari app/knowledge_base.json,
// teks khusus website ada di objek WEB di bawah.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import data from "../../public/data/knowledge_base.json";
import type { Ingredient, Lang, Text } from "./ingredients";

export interface Problem {
  name: Text;
  about: Text;
  signs: Record<Lang, string[]>;
  causes: Record<Lang, string[]>;
  products: Record<Lang, string[]>;
  care: Record<Lang, string[]>;
  avoid: Record<Lang, string[]>;
  timeline?: Text;
  see_doctor: Text;
  sources: string[];
}

export const KB = data as unknown as {
  sources: Record<string, { title: string; url: string }>;
  problems: Record<string, Problem>;
  skin_types: Record<string, { name: Text; tip: Text }>;
  skin_type_sources: string[];
  sensitive_tip: Text;
  general_warning: Text;
  ingredients: Ingredient[];
  ui: Record<string, Text>;
};

export const CLASSES = ["acne", "blackheads_pores", "dark_spots", "wrinkles"];

const WEB = {
  nav_home: { id: "Tentang", en: "About" },
  nav_photo: { id: "Cek kulit", en: "Check skin" },
  nav_ingredients: { id: "Cek bahan", en: "Check ingredients" },
  theme_dark: { id: "Mode gelap", en: "Dark mode" },
  theme_light: { id: "Mode terang", en: "Light mode" },
  hero_a: { id: "Kenali kulitmu,", en: "Meet your skin," },
  hero_b: { id: "satu area demi satu", en: "one area at a time" },
  hero_body: {
    id: "SkinSight melihat satu area wajah dari fotomu, lalu memberi tahu masalah yang paling terlihat, bagian mana yang dilihat, dan cara merawatnya.",
    en: "SkinSight looks at one area of your face in a photo, then shows the most visible problem, where it looked, and how to care for it.",
  },
  hero_start: { id: "Cek kulit sekarang", en: "Check your skin" },
  hero_second: { id: "Cek bahan produk", en: "Check product ingredients" },
  hero_free: { id: "Gratis, tanpa daftar, tanpa login.", en: "Free, no sign up, no login." },
  how_title: { id: "Empat langkah, kurang dari satu menit", en: "Four steps, under a minute" },
  how_1t: { id: "Pilih foto", en: "Choose a photo" },
  how_1: { id: "Foto wajah dari galeri atau kamera. Cahaya terang dan merata, tanpa filter.", en: "A face photo from your library or camera. Bright, even light, no filters." },
  how_2t: { id: "Pilih satu area", en: "Select one area" },
  how_2: { id: "Geser kotak ke pipi, dahi, hidung, atau dagu. Model dilatih dengan foto close-up.", en: "Move the box to a cheek, the forehead, nose, or chin. The model was trained on close-ups." },
  how_3t: { id: "Tipe kulit", en: "Skin type" },
  how_3: { id: "Dua pertanyaan tentang kulitmu di siang hari, untuk tips pelembap yang cocok.", en: "Two questions about your skin around midday, for fitting moisturizer tips." },
  how_4t: { id: "Baca hasil", en: "Read the result" },
  how_4: { id: "Masalah yang paling terlihat, skor keempat kelas, heatmap, dan cara merawat.", en: "The most visible problem, scores for all four, a heatmap, and how to care for it." },
  hero_card_label: { id: "Contoh hasil", en: "Example result" },
  problems_body: { id: "Model mengenali empat masalah yang paling sering muncul di wajah. Gambarnya ilustrasi, bukan foto pasien.", en: "The model recognizes four common facial skin problems. The pictures are illustrations, not patient photos." },
  more: { id: "Selengkapnya", en: "Learn more" },
  less: { id: "Tutup", en: "Close" },
  read_title: { id: "Cara membaca hasil", en: "How to read the result" },
  read_1t: { id: "Keyakinan, bukan keparahan", en: "Confidence, not severity" },
  read_1: { id: "82% artinya model cukup yakin jenis masalahnya, bukan bahwa kulitmu 82% bermasalah. Di bawah 70%, app memberi peringatan.", en: "82% means the model is fairly sure about the type of problem, not that your skin is 82% affected. Below 70%, the app warns you." },
  read_2t: { id: "Heatmap Grad-CAM", en: "Grad-CAM heatmap" },
  read_2: { id: "Warna merah menunjukkan bagian yang paling memengaruhi tebakan. Kalau merahnya di rambut atau latar, ulangi dengan area lain.", en: "Red shows the part that influenced the guess most. If it sits on hair or background, try another area." },
  read_3t: { id: "Skor empat kelas", en: "Scores for four classes" },
  read_3: { id: "Total selalu 100%. Kalau dua skor berdekatan, keduanya mungkin terlihat di area itu.", en: "They always add up to 100%. If two scores are close, both may be visible in that area." },
  tips_title: { id: "Foto yang memberi hasil terbaik", en: "Photos that work best" },
  tip_do: { id: "Lakukan", en: "Do" },
  tip_dont: { id: "Hindari", en: "Avoid" },
  tips_do: { id: "Cahaya siang dari jendela|Kamera sejajar, fokus tajam|Satu area memenuhi kotak|Wajah bersih tanpa makeup", en: "Daylight from a window|Camera level, sharp focus|One area fills the box|Clean face, no makeup" },
  tips_dont: { id: "Lampu kuning atau bayangan keras|Buram, filter, atau mode beauty|Wajah utuh dalam kotak|Makeup tebal menutupi kulit", en: "Yellow light or hard shadows|Blur, filters, or beauty mode|A whole face in the box|Heavy makeup covering the skin" },
  tips_lead: { id: "Empat hal yang paling memengaruhi hasil. Kiri contoh yang baik, kanan yang sebaiknya dihindari.", en: "Four things that affect the result most. Left shows what works, right shows what to avoid." },
  tip_light: { id: "Cahaya", en: "Light" },
  tip_focus: { id: "Ketajaman", en: "Sharpness" },
  tip_frame: { id: "Bingkai", en: "Framing" },
  tip_clean: { id: "Kulit bersih", en: "Clean skin" },
  chip_device: { id: "Dihitung di perangkatmu", en: "Runs on your device" },
  faq_title: { id: "Pertanyaan umum", en: "Questions" },
  faq: {
    id: "Apakah ini diagnosis?|Bukan. SkinSight adalah alat skrining untuk riset. Untuk keluhan yang sakit, menyebar, atau tidak membaik, temui dokter kulit.||Apakah fotoku disimpan?|Tidak. Model berjalan di browser. Foto tidak diunggah ke server dan hilang saat halaman ditutup.||Kenapa harus satu area, bukan wajah utuh?|Model dilatih dengan foto close-up. Pada foto wajah utuh, hasilnya mendekati tebakan acak.||Bagaimana kalau kulitku sehat?|Model selalu memilih satu dari empat masalah. Kalau keyakinannya rendah dan heatmap menyebar, kemungkinan tidak ada masalah yang menonjol.||Seberapa akurat?|Pada 557 foto uji close-up, model benar 91% (macro-F1 0.87). Bintik gelap paling sering terlewat (70% ditemukan).",
    en: "Is this a diagnosis?|No. SkinSight is a research screening aid. For anything painful, spreading, or not improving, see a dermatologist.||Is my photo stored?|No. The model runs in your browser. Your photo is never uploaded and is gone when you close the page.||Why one area instead of the whole face?|The model was trained on close-ups. On whole-face photos it is close to guessing.||What if my skin is healthy?|The model always picks one of the four problems. A low confidence with a scattered heatmap suggests nothing stands out.||How accurate is it?|On 557 close-up test photos the model was right 91% of the time (macro-F1 0.87). Dark spots are missed most often (70% found).",
  },
  feature_title: { id: "Yang kamu dapat", en: "What you get" },
  f_heat_t: { id: "Lihat alasan modelnya", en: "See the model's reasoning" },
  f_heat_b: { id: "Heatmap Grad-CAM menandai bagian kulit yang paling memengaruhi tebakan.", en: "A Grad-CAM heatmap marks the skin that influenced the guess most." },
  f_care_t: { id: "Perawatan bersumber", en: "Sourced care tips" },
  f_care_b: { id: "Tips dan kandungan yang bisa dicari, ditulis dari halaman American Academy of Dermatology.", en: "Tips and ingredients to look for, written from American Academy of Dermatology pages." },
  f_ing_t: { id: "Cek rutinitas", en: "Check your routine" },
  f_ing_b: { id: "Cari atau tempel ingredients sampai 10 produk. Lihat cocok untuk masalah dan tipe kulit apa, dan bahan kuat yang menumpuk.", en: "Search or paste ingredients from up to 10 products. See which problems and skin types they suit, and which strong actives overlap." },
  privacy_title: { id: "Fotomu tidak pernah meninggalkan perangkatmu", en: "Your photo never leaves your device" },
  privacy_body: {
    id: "Model berjalan langsung di browser. Foto hanya dipakai saat dicek, tidak diunggah, tidak disimpan, dan hilang saat halaman ditutup.",
    en: "The model runs right in your browser. Your photo is used only during the check, never uploaded or stored, and gone when you close the page.",
  },
  privacy_1: { id: "Tanpa akun", en: "No account" },
  privacy_2: { id: "Tanpa unggahan", en: "No upload" },
  privacy_3: { id: "Tanpa penyimpanan", en: "Nothing stored" },
  cta_title: { id: "Siap melihat kulitmu?", en: "Ready to look at your skin?" },
  analyze_title: { id: "Cek kulit", en: "Check your skin" },
  analyze_body: { id: "Satu area, satu hasil. Ulangi untuk area lain.", en: "One area, one result. Repeat for other areas." },
  step_photo: { id: "Foto", en: "Photo" },
  step_area: { id: "Area", en: "Area" },
  step_type: { id: "Tipe kulit", en: "Skin type" },
  step_result: { id: "Hasil", en: "Result" },
  photo_title: { id: "Pilih foto", en: "Choose a photo" },
  photo_drop: { id: "Tarik foto ke sini, atau", en: "Drop a photo here, or" },
  photo_pick: { id: "Pilih dari galeri", en: "Choose from library" },
  photo_camera: { id: "Buka kamera", en: "Open camera" },
  area_title: { id: "Pilih satu area", en: "Select one area" },
  area_size: { id: "Ukuran kotak", en: "Box size" },
  area_keys: { id: "Geser kotak. Di keyboard: panah untuk geser, + dan - untuk ukuran.", en: "Drag the box. Keyboard: arrows move, + and - resize." },
  checking: { id: "Memeriksa area...", en: "Checking the area..." },
  area_ok: { id: "Area siap dianalisis.", en: "The area is ready." },
  next: { id: "Lanjut", en: "Continue" },
  back: { id: "Kembali", en: "Back" },
  change_photo: { id: "Ganti foto", en: "Change photo" },
  type_title: { id: "Bagaimana kulitmu di siang hari?", en: "How is your skin around midday?" },
  model_loading: { id: "Menyiapkan model di perangkatmu: {pct}%", en: "Preparing the model on your device: {pct}%" },
  model_ready: { id: "Model siap", en: "Model ready" },
  model_error: { id: "Model gagal dimuat. Cek koneksi internet, lalu coba lagi.", en: "The model failed to load. Check your connection and try again." },
  retry: { id: "Coba lagi", en: "Try again" },
  result_title: { id: "Masalah yang paling terlihat di area ini", en: "Most visible problem in this area" },
  unsure_title: { id: "Tidak ada masalah yang jelas di area ini", en: "No clear problem in this area" },
  unsure_guess: { id: "Tebakan terdekat: {first}, lalu {second}. Coba foto yang lebih dekat dan tajam di bawah cahaya siang.", en: "Closest guess: {first}, then {second}. Try a closer, sharper photo in daylight." },
  unsure_guide: { id: "Kalau ini {problem}", en: "If it is {problem}" },
  doctor_short: { id: "Bukan diagnosis. Kalau terasa sakit, menyebar, atau tidak membaik, temui dokter kulit.", en: "Not a diagnosis. If it's painful, spreading or not improving, see a dermatologist." },
  example_title: { id: "Apa yang akan aku dapat?", en: "What will I get?" },
  example_label: { id: "Contoh", en: "Example" },
  example_more: { id: "Ditambah heatmap bagian yang dilihat model, keempat skor, dan tips perawatan sesuai tipe kulitmu.", en: "Plus a heatmap of where the model looked, all four scores, and care tips for your skin type." },
  not_severity: { id: "Keyakinan model, bukan tingkat keparahan.", en: "Model confidence, not severity." },
  heat_slider: { id: "Tampilkan heatmap", en: "Show heatmap" },
  guide_title: { id: "Cara merawat", en: "How to care for it" },
  look_for: { id: "Kandungan dan jenis produk", en: "Ingredients and product types" },
  again: { id: "Cek area lain", en: "Check another area" },
  new_photo: { id: "Mulai dari foto baru", en: "Start with a new photo" },
  check_products: { id: "Cek produk untuk masalah ini", en: "Check products for this problem" },
  time: { id: "Dihitung di perangkatmu dalam {ms} ms", en: "Computed on your device in {ms} ms" },
  detect_title: { id: "Empat masalah yang dikenali", en: "Four problems it recognizes" },
  acc_title: { id: "Seberapa akurat?", en: "How accurate is it?" },
  acc_short: { id: "Benar 91% pada foto close-up. Lemah pada foto wajah utuh.", en: "Right 91% of the time on close-ups. Weak on full-face photos." },
  acc_close: { id: "benar pada 557 foto uji close-up", en: "correct on 557 close-up test photos" },
  acc_f1: { id: "macro-F1 pada test yang sama", en: "macro-F1 on the same test" },
  acc_dark: { id: "bintik gelap yang ditemukan (paling lemah)", en: "of dark spots found (the weakest class)" },
  acc_face: { id: "Pada foto wajah utuh hasilnya mendekati tebakan acak (AUROC 0.45 sampai 0.69). Pilih satu area dari dekat.", en: "On full-face photos it is close to guessing (AUROC 0.45 to 0.69). Select one close area." },
  footer: { id: "SkinSight, proyek akhir Deep Learning. Alat skrining untuk riset, bukan diagnosis medis.", en: "SkinSight, a Deep Learning final project. A research screening aid, not a medical diagnosis." },
  ing_title: { id: "Cek rutinitas skincare-mu", en: "Check your skincare routine" },
  ing_loading: { id: "Memuat kamus bahan...", en: "Loading the ingredient dictionary..." },
  ing_failed: { id: "Kamus bahan gagal dimuat. Muat ulang halaman.", en: "The ingredient dictionary failed to load. Reload the page." },
  remove: { id: "Hapus", en: "Remove" },
  ing_max: { id: "Maksimal {n} produk sekaligus.", en: "Up to {n} products at once." },
  ing_lead: { id: "Cari produk atau tempel ingredients dari kemasan, sampai {n} produk. Lihat cocoknya untuk masalah dan tipe kulit apa, serta bahan yang perlu diperhatikan.", en: "Search for a product or paste the ingredients from the package, up to {n} products. See which skin problems and skin types they suit, and what to watch out for." },
  tab_search: { id: "Cari produk", en: "Search" },
  tab_paste: { id: "Tempel ingredients", en: "Paste ingredients" },
  edit_product: { id: "Ubah", en: "Edit" },
  done_product: { id: "Selesai", en: "Done" },
  empty_product: { id: "Belum ada ingredients", en: "No ingredients yet" },
  count_ing: { id: "{n} bahan", en: "{n} ingredients" },
  fit_title: { id: "Cocok untuk apa?", en: "What does it suit?" },
  fit_problems: { id: "Masalah kulit", en: "Skin problems" },
  fit_none: { id: "Tabel kami tidak menemukan bahan yang bisa dikaitkan dengan empat masalah ini.", en: "Our table found no ingredient linked to the four problems." },
  fit_types: { id: "Tipe kulit", en: "Skin types" },
  fit_selected: { id: "Pilihanmu", en: "Your choice" },
  reason_uv: { id: "Ada filter UV. Sunscreen disarankan untuk masalah ini, cek SPF di label.", en: "Contains UV filters. Sunscreen is advised for this problem, check the SPF on the label." },
  type_dry: { id: "Kering", en: "Dry" },
  type_oily: { id: "Berminyak", en: "Oily" },
  type_sensitive: { id: "Sensitif", en: "Sensitive" },
  type_pregnant: { id: "Hamil atau menyusui", en: "Pregnant or breastfeeding" },
  st_good: { id: "Ada bahan pendukung", en: "Has supporting ingredients" },
  st_care: { id: "Perlu hati-hati", en: "Take care" },
  st_unknown: { id: "Tidak ada petunjuk", en: "No signal" },
  st_nothing: { id: "Tidak ditemukan pewangi atau alkohol di tabel kami", en: "No fragrance or alcohol from our table found" },
  st_no_flag: { id: "Tidak ditemukan bahan yang kami tandai", en: "No ingredient we flag was found" },
  fit_note: { id: "Berdasarkan nama bahan saja. Kadar, pH, dan reaksi kulitmu tidak diketahui. Tes dulu produk baru.", en: "Based on ingredient names only. Amounts, pH, and how your skin reacts are unknown. Patch test new products." },
  camera_title: { id: "Ambil foto", en: "Take a photo" },
  camera_shot: { id: "Jepret", en: "Capture" },
  camera_flip: { id: "Balik kamera", en: "Flip camera" },
  camera_close: { id: "Tutup", en: "Close" },
  camera_denied: { id: "Kamera tidak bisa dibuka. Izinkan akses kamera, atau pilih foto dari galeri.", en: "The camera could not be opened. Allow camera access, or choose a photo instead." },
  search_label: { id: "Cari produk", en: "Search a product" },
  search_placeholder: { id: "Cari produk, misalnya nama merek", en: "Search a product, e.g. a brand name" },
  search_button: { id: "Cari", en: "Search" },
  search_none: { id: "Belum ada di database terbuka. Ketik ingredients dari kemasan.", en: "Not in the open database yet. Type the ingredients from the package." },
  search_error: { id: "Pencarian gagal. Cek koneksi, atau ketik ingredients dari kemasan.", en: "Search failed. Check your connection, or type the ingredients from the package." },
  search_note: { id: "Dari Open Beauty Facts. Hanya kata pencarian yang dikirim. Banyak produk lokal belum tercatat, jadi cocokkan dengan kemasan.", en: "From Open Beauty Facts. Only your search words are sent. Many local products are missing, so compare with the package." },
} satisfies Record<string, Text>;

export type Key = keyof typeof WEB;

interface I18n {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** teks khusus website */
  w: (key: Key, values?: Record<string, string | number>) => string;
  /** teks dari knowledge_base.json */
  u: (key: string, values?: Record<string, string | number>) => string;
}

const fill = (text: string, values: Record<string, string | number> = {}) =>
  text.replace(/\{(\w+)\}/g, (all, name) => String(values[name] ?? all));

const Context = createContext<I18n | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setState] = useState<Lang>("id");
  useEffect(() => {
    const saved = localStorage.getItem("lang");
    if (saved === "en" || saved === "id") setState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = useCallback((next: Lang) => {
    localStorage.setItem("lang", next);
    setState(next);
  }, []);
  const value: I18n = {
    lang,
    setLang,
    w: (key, values) => fill(WEB[key][lang], values),
    u: (key, values) => fill(KB.ui[key][lang], values),
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useI18n(): I18n {
  const context = useContext(Context);
  if (!context) throw new Error("useI18n harus dipakai di dalam LanguageProvider");
  return context;
}
