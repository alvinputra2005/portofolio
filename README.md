# Portofolio Alvin

Website portofolio responsif dengan Next.js 16 App Router, TypeScript, Tailwind CSS 4, Motion, dan Lucide. Font Montserrat untuk judul/navbar, Poppins untuk teks, dan Outfit untuk wordmark disajikan lokal melalui Fontsource. Desain terinspirasi dari [Vegliano Celo](https://veglianocelo.framer.website/).

## Menjalankan proyek

Panel pengelolaan ada di **`/alvin-ganteng`**. Neon PostgreSQL menyimpan konten, berkas media, dan sesi admin. Halaman publik `/` tetap tanpa login. Panduan pengaturan dan pemulihan backup tersedia di [docs/admin-setup.md](docs/admin-setup.md).

Tanpa koneksi database, beranda menampilkan snapshot lokal. Dengan koneksi aktif, beranda membaca publikasi dari Neon. Salin `.env.example` ke `.env.local`, isi koneksi, dan mulai ulang server.

Gunakan Node.js **20.9 atau lebih baru** dan npm. Dari folder proyek:

```sh
npm install
npm run dev
```

Buka `http://localhost:3000`. Untuk memeriksa TypeScript dan lint:

```sh
npm run check
```

## Build dan preview

```sh
npm run build
npm run preview
```

Build menghasilkan aplikasi server Next.js dalam `.next/`. Preview tersedia di `http://localhost:3000`; hentikan dengan `Ctrl+C`. Jika port digunakan, jalankan `npm run preview -- --port 3001`. Variabel lingkungan `PORT` juga didukung.

`npm start` menjalankan backend produksi lokal dengan `next start`. Ekspor statis lama tidak lagi digunakan untuk fitur admin dan AI. Tidak ada deployment otomatis.

## Struktur

```text
src/
  app/                   Halaman utama, layout, metadata, dan CSS global
  components/            Komponen antarmuka portofolio
  data/portfolio.ts      Profil, proyek, kategori, dan informasi kontak
public/
  images/                Foto profil dan aset proyek
scripts/
  preview.mjs            Server preview statis tanpa dependensi tambahan
```

## Mengisi portofolio

Konten proyek dan pengalaman saat ini adalah **contoh**, bukan klaim riwayat nyata. Ganti dengan informasi yang benar. Foto profil menggunakan foto asli `Dokumentasi/Foto Alvin.png`, disalin ke `public/images/alvin-profile.png` dan dioptimalkan sebagai `alvin-profile.webp` tanpa mengubah foto sumber.

- Edit `src/data/portfolio.ts` untuk `profile.name`, `profile.initials`, `profile.role`, `profile.bio`, `profile.about`, dan `profile.location`, serta isi `projects`, `experiences`, dan `services` dengan informasi Anda.
- Narasi hero dan Tentang sudah mengikuti CV pengguna: hero memakai `profile.bio` untuk merangkum peran dan fokus; Tentang memakai `profile.about` untuk latar pendidikan, pengalaman, dan cara kerja. Versi Inggrisnya ada di `getLocalizedPortfolio` pada `src/data/translations.ts`.
- Foto profil menggunakan `profile.portrait`. Masukkan foto proyek ke `public/images/`, lalu isi `projects[].image` dengan path lokal seperti `/images/proyek-pertama.jpg`. Nilai `null` menampilkan kartu placeholder yang sudah dirancang.
- Ubah `projects[].isPlaceholder` menjadi `false` setelah isi proyek asli tersedia untuk menghilangkan catatan konsep sementara.
- Setiap proyek memiliki satu `category`, misalnya `"Desain Grafis"`, sesuai pilihan di `projectCategories`. Tambahkan kategori pada daftar tersebut jika diperlukan agar filter bekerja dengan tepat.
- Email serta tautan WhatsApp, Instagram, GitHub, dan LinkedIn sudah diisi melalui `profile.email` dan `profile.socialLinks[].href`. WhatsApp memakai format internasional `wa.me`; email memakai `mailto:`. CV disajikan dari PDF yang tersimpan di public/documents dan diunduh dari bagian Tentang.
- Bagian Tentang langsung mengikuti hero. Foto transparannya memakai `profile.aboutPortrait`; `profile.statistics.projects` dan `competitions` berisi `"10+"` serta `"5+"`. `experience` berisi angka tahun `1.5`, ditampilkan sebagai `1,5` dalam bahasa Indonesia dan `1.5` dalam bahasa Inggris. Nilai `null` menampilkan `—`.
- Bagian Pengalaman mengikuti Tentang dengan tiga peran asisten praktikum di Universitas Negeri Malang: Sistem Informasi, Basis Data, dan Algoritma Pemrograman, masing-masing 4 bulan. Logo lokal `public/images/logo-um.webp` disalin dari `Dokumentasi/Logo UM.webp`. Empat elemen `experiences[].photos` masih `null` dan menampilkan placeholder dokumentasi. Isi dengan path foto asli saat tersedia. Terjemahan Inggrisnya ada di `englishExperiences` pada `src/data/translations.ts`.
- Urutan halaman dan navbar: Tentang → Pengalaman → Proyek → Sertifikat → Tech Stack → Kontak. Proyek memakai tiga kolom SaaS, SCM, dan ERP dengan satu cover per proyek. Isi `softwareProjects[].title`, `year`, `role`, `description`, `logo`, dan `photos` di `src/data/portfolio.ts`, serta `englishSoftwareProjects` di `src/data/translations.ts` untuk versi Inggris. Set `isPlaceholder: false` setelah data asli siap. Data proyek desain lama tetap tersimpan di `projects` dan tidak ditampilkan pada halaman.
- Section Achievements terpisah tidak ditampilkan pada beranda dan navbar. Arsip `/pencapaian/` tetap tersedia. Dokumen prestasi ditampilkan melalui kategori Achievements pada galeri sertifikat.
- Credentials & Recognition berada setelah Proyek, dengan tiga kategori: Certifications (default), Achievements, dan Activities. Galeri menampilkan maksimal tiga kartu dokumen per kelompok. Kelompok berisi satu atau dua kartu tetap berada di tengah. Satu PDF tetap satu kartu; seluruh halamannya tampil bersama dalam View Details yang berukuran maksimal 720px dan berada di tengah, dengan tautan ke berkas asli. Galeri memuat 20 dokumen dan 21 halaman dari folder `Sertifikasi`, `prestasi`, dan `Kegiatan`. Navigasi mendukung panah, titik, keyboard (kiri/kanan, Home, End), drag mouse, serta swipe sentuh. Escape menutup detail. Publikasi CMS yang bukan contoh juga ditambahkan sesuai kategori. Gradasi hover dan gaya keterangan memakai aturan yang sama dengan Experience.
- Sumber dokumen dipetakan di `scripts/import-credentials.mjs`; judul, penyelenggara, rentang bulan, logo, dan deskripsi ada di `src/data/credential-details.json`. Setelah mengubah metadata saja, jalankan `node scripts/import-credentials.mjs --metadata-only`. Setelah menambah atau mengganti berkas, perbarui daftar sumber lalu jalankan `node scripts/import-credentials.mjs` (memerlukan Poppler pada PATH). Script menghasilkan `src/data/local-credentials.json`, pratinjau WebP di `public/images/credentials/`, dan salinan berkas asli di `public/documents/credentials/`. Periksa galeri pada server yang aktif dengan `node scripts/verify-credentials.mjs`; gunakan variabel `PORTFOLIO_URL` jika alamat server berbeda dari `http://127.0.0.1:3000`.
- Tech Stack setelah Sertifikat & Penghargaan memuat kartu UI/UX & Product Design, Front End, dan Back End. Strip logo berjalan otomatis dan memasukkan Figma, FigJam, Canva, serta Framer. Preferensi pengurangan gerakan menghentikan animasi dan mengizinkan gulir horizontal.
- Hero menampilkan tombol Hubungi Aku / Contact Me untuk membuka informasi kontak dan Lihat Proyek / View Projects di sampingnya untuk menuju `#proyek`. Tombol Unduh CV / Download CV berada di Tentang Aku, menggantikan tombol Profil Media Sosial dan ikon Instagram/LinkedIn. Tombol CV mengunduh PDF langsung. Bagian Tentang langsung mengikuti hero.
- Foto hero dan Tentang menggunakan komponen `src/components/portrait-motion.tsx` yang sama: kemiringan maksimal 3°, cahaya mengikuti kursor, dan lingkaran kuning bergerak berlawanan untuk memberi kedalaman. Saat kursor keluar, foto kembali rata dan cahaya menghilang. Crop dan koreksi tampilan foto Tentang tetap diatur melalui CSS. Preferensi pengurangan gerakan menghentikan animasi dan respons kursor tersebut; sentuhan di HP tidak memicu tilt.
- Navbar memiliki wordmark `alvin.` di kiri. Navbar, hero, seluruh bagian konten, dan footer memakai margin kiri/kanan simetris yang sama melalui `--portfolio-page-left` dan `--portfolio-page-right`. Menu berubah ke tampilan mobile pada lebar 1100px ke bawah. Panel menu menempel di bawah navbar tanpa padding atas, bergeser turun saat dibuka, dan naik saat ditutup. Preferensi pengurangan gerakan menonaktifkan animasi tersebut.
- Footer berwarna biru `--blue` (`#005a91`) menampilkan judul serta deskripsi kolaborasi rata tengah, tanpa deretan ikon sosial atau tombol tambahan. Bahasa Indonesia menampilkan “Mari Bekerja Sama”; pilihan Inggris di navbar mengubahnya menjadi “Let's Work Together”. Baris nama, hak cipta, dan kembali ke atas tetap berada di bawahnya. Tautan navbar `#kontak` mengarah langsung ke footer; tombol kontak utama tersedia di hero.
- Sesuaikan `siteSettings.title`, `siteSettings.description`, dan `siteSettings.year` di file data yang sama. Layout menggunakan pengaturan ini untuk metadata halaman.

Antarmuka menyediakan menu responsif dan dialog kontak dengan tombol Email dan WhatsApp. Animasi menghormati preferensi pengurangan gerakan perangkat. Tombol Email membuka aplikasi email pengguna melalui `mailto:`.

Beranda, Tentang, dan navbar dipisahkan ke `src/components/hero.tsx`, `src/components/about.tsx`, dan `src/components/site-header.tsx`. Styling ada di `src/app/reference-home.css`; pola gelombang ringan `public/images/hero-pattern.svg` diteruskan hingga kontak dan footer. Navbar menyediakan penanda bagian aktif, hover biru transparan, serta menu mobile yang menutup lewat Escape, klik di luar, atau pemilihan tautan.

Scroll menggunakan Lenis melalui `src/components/smooth-scroll.tsx`: roda mouse dan tautan antarbagian bergerak halus dengan `lerp: 0.075`, sementara sentuhan tetap menggunakan scroll native perangkat. Jarak navbar mengikuti `scroll-padding-top`. Dialog menghentikan scroll halaman dan tetap bisa digulir sendiri; menutupnya mengaktifkan scroll kembali. Preferensi pengurangan gerakan berlaku langsung tanpa reload. Setelah build, jalankan `node scripts/verify-scroll.mjs` untuk memeriksa integrasi ini.

## Bahasa dan foto hero

Tombol globe di navbar mengganti bahasa Indonesia/Inggris tanpa memuat ulang halaman. Pilihan disimpan di localStorage dan atribut `lang` dokumen ikut diperbarui. Default bahasa Indonesia. Terjemahan UI dan konten Inggris ada di `src/data/translations.ts`; data dasar Indonesia tetap di `src/data/portfolio.ts`. `LanguageProvider` mengelola bahasa di seluruh komponen. Nama proyek dan teks ilustrasi konsep dipertahankan sebagai bagian dari karya.

`profile.heroPortrait` memakai `public/images/alvin-hero-framed.webp`, hasil framing foto transparan pengguna `Dokumentasi/Foto Alvin Terbaru.png`. `profile.aboutPortrait` memakai `public/images/alvin-about-seated-v2.webp` dari versi terbaru `Dokumentasi/Foto Alvin 2.png` (pose duduk), dengan ruang transparan kosong dipangkas. Card foto Tentang mengikuti ukuran card hero; foto hero berada di atas teks dan terpusat pada HP. Sumber dan riwayat aset dicatat di [docs/hero-image-edit.md](docs/hero-image-edit.md). Jalankan `node scripts/verify.mjs` untuk memeriksa kedua bahasa, preferensi setelah reload, navigasi, filter, dialog, dan layout empat ukuran layar; Windows memakai Chrome yang terpasang. Di lingkungan lain, set `BROWSER_PATH` ke browser Chromium yang sesuai atau siapkan browser Playwright.

## Deployment

Hosting harus mendukung backend Next.js. Gunakan `DATABASE_URL` yang sama saat build dan saat server berjalan agar beranda pertama kali menyajikan konten CMS yang sudah terbit. Publikasi konten dari admin langsung memperbarui beranda tanpa rebuild.
