# SkinSight: Notebook Hasil Run

COMP6826001 Deep Learning, Final Project. Semua notebook di folder ini sudah dijalankan di Kaggle dan outputnya tersimpan. Baca sesuai urutan.

| Urutan | File | Isi |
| ------ | ---- | --- |
| 1 | `02_data.ipynb` | Audit data, duplikat, face crop, split train/validation/test |
| 2 | `03_train_B0.ipynb` | Baseline: CNN dari nol |
| 3 | `03_train_E1.ipynb` | Transfer learning EfficientNetV2B0 (model yang dipakai app) |
| 4 | `03_train_E2.ipynb` | Multi-task (masalah kulit dan tipe kulit), hasil negatif |
| 5 | `03_train_E3.ipynb` | Eksperimen augmentasi |
| 6 | `03_train_E5.ipynb` | Backbone ringan MobileNetV3 |
| 7 | `04_evaluate.ipynb` | Perbandingan run, test set, full face, error analysis, Grad-CAM, shortcut check |

## Catatan versi kode

Satu notebook training dipakai untuk semua eksperimen, dengan pilihan `EXPERIMENT`. Kode berkembang di antara run:

- **B0** memakai versi paling awal: tampilan kurva dan log learning rate berbeda, dan belum ada tabel diagnosis.
- **E1 dan E2** dijalankan sebelum definisi E3 dan E5 diubah menjadi satu head, dan sebelum pembersihan kecil pada log training.
- **E3 dan E5** memakai logika yang sama dengan versi akhir `notebooks/03_train.ipynb`.

- **Tabel diagnosis di `03_train_E2.ipynb`** tertulis "14 dari 22". File history run itu punya satu baris epoch dobel. Angka yang benar adalah epoch terbaik 13 dari 21 epoch, seperti pada `04_evaluate.ipynb` (Tabel 2), yang membuang baris dobel sebelum membuat kurva.

Perbandingan kode menunjukkan perbedaan tersebut ada pada log, tampilan, dan definisi eksperimen lain, bukan pada data pipeline, model, atau loss dari eksperimen yang dijalankan.

Notebook berisi contoh gambar wajah dari dataset publik. Folder ini untuk penilaian saja, tidak untuk dipublikasikan ulang.
