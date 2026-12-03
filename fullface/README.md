# SkinSight Full Face (versi B, sedang dibangun)

Versi lanjutan yang terpisah dari final project. Versi A (`notebooks/`, `app/`) tidak bergantung pada folder ini.

Status (2026-11-30): ikut dinilai. `notebooks/01_data.ipynb` sudah dijalankan di Kaggle. `notebooks/02_train.ipynb` sudah lolos dry run, training penuh belum selesai.

## Tujuan

Dari satu foto wajah utuh: temukan beberapa masalah sekaligus, tunjukkan lokasinya, dan boleh menjawab "tidak terlihat masalah".

## Kenapa model versi A tidak cukup

Data latih versi A punya satu label per foto close-up. AUROC full face versi A berkisar 0.45 sampai 0.69. Yang perlu diganti adalah labelnya: perlu kotak atau mask per temuan.

## Rancangan

```text
Foto
 -> cek kualitas (wajah, blur, cahaya)
 -> mask area kulit
 -> detector lesi (komedo, jerawat meradang, bekas gelap, bekas merah)
 -> segmentasi kerutan
 -> hasil per area, atau "tidak terlihat masalah"
 -> aturan: temuan + kuesioner + pantangan -> bahan yang relevan
```

Framework tetap Keras. Kandidat: object detection dari KerasHub, U-Net untuk segmentasi. Dukungannya di image Kaggle perlu dicek dulu.

## Fase dan gerbang

| Fase | Kerja | Lanjut kalau |
| ---- | ----- | ------------ |
| 0 | Tentukan daftar temuan bersama dermatolog | Definisi tiap kelas tertulis |
| 1 | Audit dataset: lisensi, asal foto, format anotasi, duplikat, ras dan warna kulit | Lisensi jelas dan anotasi layak |
| 2 | Test set full face berlabel ahli, dengan persetujuan pemilik foto | Test set terkunci sebelum training |
| 3 | Baseline detector, satu jenis temuan dulu (jerawat) | Lebih baik dari baseline di validation |
| 4 | Tambah kelas dan segmentasi, eksperimen satu variabel per run | Tiap kelas punya metric sendiri |
| 5 | Evaluasi dan app | Target disetujui terpenuhi |

Metric: AP per kelas (detection), Dice dan IoU (segmentasi), salah alarm pada kulit tanpa masalah, hasil per kelompok warna kulit dengan jumlah sampel. Angka target ditetapkan setelah fase 1.

## Kandidat data (belum diaudit)

| Dataset | Isi menurut sumber | Yang harus dicek |
| ------- | ------------------ | ---------------- |
| [ACNE04-v2](https://github.com/AIpourlapeau/acne04v2) | Anotasi lesi jerawat berbentuk lingkaran | Lisensi foto asli dan anotasi |
| [FFHQ-Wrinkle](https://arxiv.org/abs/2408.10060) | Mask kerutan | Lisensi non-komersial, cara unduh |
| [Skin Problems Detection](https://universe.roboflow.com/augment-gkvan/skin-problems-detection) | Kotak jerawat, pori, komedo | Asal foto, kualitas label, duplikat |

## Aturan yang tetap berlaku

Bukan diagnosis. Foto pengguna tidak disimpan. Tanpa merek. Tidak ada hasil yang ditulis sebelum benar-benar dijalankan.
