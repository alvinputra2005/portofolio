# Menjalankan Alvin Studio dengan Neon

Panel admin ada di `/alvin-ganteng` dan beranda publik ada di `/`. Aplikasi Next.js membaca Neon PostgreSQL dari server. Database menyimpan konten, media publik dan privat, desain mockup, serta sesi admin.

## 1. Konfigurasi koneksi

Salin `.env.example` ke `.env.local` lalu isi pengaturan berikut dari Neon Console. Gunakan koneksi TLS dan simpan kredensial di file yang diabaikan Git.

| Variabel | Kegunaan |
| --- | --- |
| `DATABASE_URL` | Koneksi PostgreSQL pooled untuk aplikasi Next.js |
| `DATABASE_URL_UNPOOLED` | Koneksi PostgreSQL langsung untuk impor backup dan pengelolaan akun |
| `LOCAL_ADMIN_NO_AUTH` | Aktifkan hanya untuk `next dev` di alamat loopback |
| `GEMINI_API_KEY` | Opsional untuk usulan AI |
| `GEMINI_MODEL` | Model Gemini yang dipakai editor |

## 2. Pulihkan backup Supabase

Siapkan dump database `.backup.gz` dan ZIP objek Storage dari proyek yang sama. Periksa dahulu lalu impor keduanya ke database tujuan yang kosong.

```powershell
npm.cmd run db:check -- "path/to/db_cluster.backup.gz" "path/to/storage.zip"
npm.cmd run db:restore -- "path/to/db_cluster.backup.gz" "path/to/storage.zip"
```

Importer membaca data aplikasi dari blok COPY tanpa menjalankan SQL bawaan dump. Ia membuat skema dari `neon/schema.sql`, memeriksa relasi antara database dan ZIP, serta mencocokkan checksum setiap file sebelum commit. Impor batal jika database tujuan sudah berisi konten. Dump yang berisi akun Supabase Auth memerlukan migrasi akun terpisah.

Untuk database kosong tanpa backup, jalankan isi `neon/schema.sql` melalui Neon SQL Editor. Konten statis di repositori tetap dipakai sebagai cadangan beranda ketika koneksi gagal.

## 3. Siapkan akses admin

Untuk pengembangan di perangkat sendiri, set `LOCAL_ADMIN_NO_AUTH=true`. Jalankan `npm.cmd run dev` lalu buka `http://127.0.0.1:3000/alvin-ganteng`. Akses langsung hanya aktif dalam development dari alamat loopback.

Untuk login biasa, buat akun dengan email dan password unik minimal 12 karakter. Gunakan PowerShell untuk mengirim password dari prompt tersembunyi ke stdin:

```powershell
$portfolioPassword = Read-Host "Password admin" -AsSecureString
[System.Net.NetworkCredential]::new("", $portfolioPassword).Password | npm.cmd run db:admin -- admin@example.com
Remove-Variable portfolioPassword
```

Perintah yang sama mengganti password dan mencabut sesi akun tersebut. Gunakan HTTPS untuk login pada deployment. Set `DATABASE_URL` pada lingkungan server hosting yang mendukung Next.js.

## 4. Mengelola konten

Konten publik memakai cache server 60 detik. Publikasi, penarikan, penghapusan konten, dan penerbitan urutan langsung membatalkan cache terkait; simpan draft tidak mengubah cache publik. Perubahan langsung lewat Neon Console dapat menunggu refresh cache. Daftar admin dikirim bersama halaman dan hanya memuat jenis konten yang dibuka. Preview gambar privat disajikan lewat endpoint admin yang memeriksa sesi.

- Menu utama admin menampilkan Profil, Pengalaman, Proyek, Pencapaian, dan Sertifikat & Penghargaan. Grup Keahlian, Teknologi & Alat, Pengaturan, dan Pustaka Media tidak lagi menjadi menu/pintasan dashboard.
- Pilih menu, tambahkan atau edit data, lalu **Publish**. Tombol ini menyimpan isian dan menerbitkannya sekaligus. Formulir hanya menampilkan **Publish** dan **Delete**; profil tunggal hanya dapat diperbarui, dan Delete aktif setelah entri biasa tersimpan.
- Editor memakai satu formulir bahasa Inggris. Terjemahan lama dipakai sebagai cadangan untuk entri yang belum memiliki salinan Inggris.
- **Publish** menyalin isian tersimpan menjadi snapshot publik. Publik melihat pembaruan setelah reload, tanpa rebuild. Tombol preview, simpan draft, dan tarik dari publik sudah dihapus dari formulir.
- **Delete** meminta konfirmasi lalu menghapus entri dan versi publiknya. Konten kosong tetap kosong, tidak digantikan dummy lama.
- Panah atas/bawah mengatur urutan draft. **Publish order** hanya menerapkan urutannya tanpa menerbitkan revisi teks yang belum siap.
- Pengalaman memakai satu foto dengan caption hover dan crop 0–100. Menaikkan angka membuat isi foto bergeser ke atas dalam kotak.
- Gambar menerima JPEG/PNG/WebP sampai 10 MB, PDF sampai 20 MB. Upload SVG baru ditolak; SVG bawaan proyek hanya diimpor sebagai aset tepercaya saat seed.
- Pustaka menyimpan berkas yang dilepas dari formulir. Hapus manual jika tidak digunakan; penghapusan ditolak bila masih dirujuk draft, publikasi, atau desain.

Media privat hanya dilayani lewat panel admin. Saat konten diterbitkan, file disalin ke penyimpanan publik di database. Salinan publik dipertahankan hingga media dihapus dari pustaka.

Experience and Projects have editable public detail pages. Use Card summary for a short preview and Description for the full text. Background, Process and contribution, and Outcome are optional. The editor shows one English form. Existing content uses its English copy where available, and changes go live after you select Publish. The former Achievements admin menu and schema are retired; list, creation, editing, publishing, deletion, and reordering APIs exclude that content type. Historical database records and public archive reading are preserved. Award documents continue to appear in the Achievements category of Credentials.

Use **Photo hover caption** to add a short label over a card photo. **Caption character limit** can be set per card from 1 to 200 characters, with 140 as the default. The form shows the current count and asks you to shorten the text or raise the limit before publishing if it is too long. Leave the caption blank to show the photo without a caption.

In **Certificates & Awards**, upload an image under **Certificate or award images** and select **Publish** to show it on the card. You can add a **PDF document** for visitors to open from the card details.

## 5. Membuat cover proyek

Buka **Proyek → Edit → Mockup**. Editor memakai satu template persegi **1200×1200**, dengan dua slot mockup tetap. Gunakan **Choose image** atau **Replace image** pada setiap slot untuk membuka pemilih file perangkat. Pilih Desktop, Mobile, atau gabungan melalui dropdown. Frame perangkat dirender dengan Three.js saat WebGL tersedia.

Untuk gambar layar HP pada slot bawaan, gunakan screenshot portrait **1080×2400 px** (sekitar 9:20), tanpa bingkai HP tambahan. Layar bagian dalam mendekati rasio 1:2,216 setelah bezel; ukuran ini hampir tepat memenuhi layar. Screenshot **390×864 px** juga sesuai untuk sumber kecil, sedangkan **1440×3200 px** cocok untuk sumber lebih tajam. Mode Contain menjaga seluruh screenshot terlihat; Cover memenuhi layar dengan sedikit crop bila rasionya berbeda. Dimensi ekspor seluruh komposisi tetap **1200×1200 px**.

Subjudul berada setelah judul dalam formulir. Deskripsi hanya tampil di bawah perangkat; headline dan tulisan tangan sudah dihapus. Foto `public/images/mockup/kota.jpeg` berasal dari `Dokumentasi/Kota.jpeg`, dengan crop gedung dan opasitas awal 10% pada area berwarna. Opasitas serta crop foto dapat disesuaikan. Pola dekorasi tetap dibatasi pada area putih. QR Prototype dan Case Study ditampilkan jika tautannya diisi. Desain lama dinormalisasi ke format persegi; referensi gambar tambahan lama tetap disimpan agar tidak hilang.

Tombol **Attach to project** berada di bawah editor. Satu aksi menyimpan desain JSON dan membuat PNG 1200×1200 pada cover galeri draft proyek. Publikasikan proyek dari tab **Form Data** saat sudah siap. Tidak ada tombol simpan salinan, unduh PNG, atau pemilih slot galeri di editor.

Logo/screenshot tidak digambar ulang oleh AI. Tulis arahan, klik **Minta usulan**, tinjau, lalu **Terapkan** atau **Batal**. Elemen terkunci dan referensi aset dipertahankan oleh server. Tanpa Gemini key, editor manual tetap berfungsi. Permintaan dibatasi 5 per menit per admin pada proses server lokal; reset ketika server restart. Tidak ada biaya AI saat hanya mengedit manual. Ketika meminta usulan, gambar terpilih dan arahan dikirim ke Gemini.

## 6. Verifikasi

```powershell
npm.cmd run typecheck
npm.cmd run test:cms
npm.cmd run test:order
npm.cmd run build
npm.cmd run test:admin
```

Uji browser admin menjalankan aplikasi dengan database PostgreSQL dalam memori yang memakai skema Neon.
