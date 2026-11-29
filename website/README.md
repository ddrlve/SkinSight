# SkinSight Web

Website SkinSight (Next.js). Model E1 berjalan di browser dengan ONNX Runtime Web, jadi foto tidak dikirim ke server.

## Menjalankan

```bash
cd website
npm install
npm run dev        # http://localhost:3000
npm run build      # build produksi
```

`npm run dev` dan `npm run build` menyalin `app/knowledge_base.json`, `app/inci.json`, dan file runtime ke `public/` (di-gitignore). Teks dan data medis hanya diubah di folder `app/`.

## Struktur

| Lokasi | Isi |
| ------ | --- |
| `src/app/` | Beranda (tentang SkinSight), `/analyze` (cek kulit), `/ingredients` |
| `src/components/` | Langkah Foto, Area, Tipe kulit, Hasil, dan cek ingredients |
| `src/lib/` | Preprocessing, Grad-CAM, Web Worker model, cek ingredients, teks, gerak dan tema |
| `public/model/` | Model ONNX, metadata, detektor wajah MediaPipe (BlazeFace) |
| `scripts/` | Sinkron data, konversi model, data pembanding |
| `tests/` | Uji kesetaraan website dengan app Python |
| `design/` | Referensi desain |

## Konversi model dan bukti kesetaraan

```bash
python website/scripts/convert_model.py   # dari root repo, butuh tf2onnx dan onnx
python website/scripts/make_fixtures.py   # dari root repo
cd website && npm test
```

Hasil pada 2026-11-29:

| Uji | Hasil |
| --- | ----- |
| ONNX vs Keras, input sama, 155 gambar | kelas teratas sama 155/155, selisih skor maksimal 0.0000026 |
| Pipeline website (resize di JavaScript) vs app Python, 40 gambar | kelas teratas sama 40/40, selisih skor maksimal 0.0028 |
| Cek ingredients, 7 label | sama persis |

Gambar uji adalah potongan figure notebook dan derau acak. Uji ini membuktikan kesetaraan, bukan akurasi.

## Deploy ke Vercel

1. Push repo ke GitHub.
2. Di vercel.com: Add New Project, pilih repo.
3. **Root Directory**: `website`. Pastikan opsi menyertakan file di luar root directory aktif, karena build membaca `../app`.
4. Deploy.

Header COOP dan COEP di `next.config.ts` mengaktifkan multi-thread. Karena itu gambar atau skrip dari domain lain tidak bisa disisipkan tanpa header yang sesuai.

## Keamanan

`next.config.ts` memasang Content-Security-Policy, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, dan `Permissions-Policy` (kamera hanya untuk situs ini). Satu-satunya server luar yang boleh dihubungi adalah Open Beauty Facts untuk pencarian produk. Kalau menambah layanan luar, tambahkan domainnya di `connect-src`.

## Kecocokan produk

Tab cek ingredients menampilkan masalah dan tipe kulit yang didukung bahan dalam sebuah produk. Dasarnya hanya tabel bahan bersumber di `app/knowledge_base.json` dan fungsi `uv-filter` dari kamus INCI. Kadar dan pH tidak diketahui. Fitur ini hanya ada di website.

## Menambah model full face nanti

Tambahkan file model dan metadata baru di `public/model/`, lalu keluaran berupa daftar temuan dengan kotak. Alur halaman tidak perlu diganti, tetapi tampilan hasil perlu menggambar kotak.
