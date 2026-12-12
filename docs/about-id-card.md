# Kartu profil interaktif di Tentang Aku

Kartu menggantikan panel foto lama di bagian `#tentang`. Foto asli kedua Alvin tetap memakai `public/images/alvin-about-seated-v2.webp`, tanpa regenerasi wajah. Nama dan peran dirender sebagai teks HTML agar tetap tajam dan dapat diakses. Palet mengikuti biru dan kuning portofolio.

- `src/components/about-id-card.tsx` merender kartu HTML dan pengait. `src/components/about-id-card-physics.tsx` dimuat ketika bagian About mendekati layar.
- React Three Fiber menampilkan pita MeshLine dari kurva Catmull–Rom yang mengikuti titik tetap, tiga titik tali, dan klip kartu. Rapier menangani gravitasi, sendi tali, pantulan, serta momentum setelah drag. Selama drag, posisi kartu mengikuti posisi pointer yang diproyeksikan ke bidang 3D.
- Motion dan SVG menyediakan fallback saat WebGL tidak tersedia. Reduced Motion memakai kartu 2D tanpa animasi masuk. Mouse, sentuhan, tombol panah, Enter/Spasi, serta Escape/Home tetap tersedia.
- Pemeriksaan mencakup `npm run build`, `node scripts/verify-id-card-physics.mjs`, dan `node scripts/verify-id-card.mjs`.

## Aset hasil generasi

Tool: built-in `image_gen`, generasi baru, latar tidak transparan. Aset akhir untuk aplikasi: `public/images/alvin-id-artwork.webp` (864 × 1152, sekitar 122 KiB). Ini grafis cetak kartu; foto, teks, tali, dan pengait dipasang oleh kode. Tidak meniru desain kartu pada foto referensi.

Prompt yang digunakan:

```text
Use case: stylized-concept. Asset type: original printed artwork for the front of an interactive personal portfolio ID badge, later assembled in HTML with a real portrait and live typography. Generate ONLY the flat full-bleed artwork, portrait aspect ratio 3:4, no mockup or perspective. Visual direction: refined contemporary Indonesian software engineer portfolio in cobalt ocean blue (#005a91), luminous sky blue (#38b4ff), white and a restrained vivid warm yellow (#ffe000). Upper 65 percent: rich layered blue abstract fluid topographic relief with softly lit translucent sculptural waves, fine printed grain, an open uncluttered center reserved for a portrait, one cropped yellow orbital arc toward the upper-right edge and a smaller subtle yellow curved accent at lower-left. Lower 35 percent: a clean nearly-white field, subtly curved transition from the blue above; leave completely empty for name and role typeset by code. Sophisticated editorial print design, crisp edges, plausible high-quality satin PVC print texture, balanced rather than busy. Artwork fills entire rectangular canvas edge-to-edge. No people, no face, no text or lettering, no logos, no QR codes, no barcode, no lanyard, no clip, no outer card outline, no border, no rounded corners, no cast shadow, no surrounding background, no 3D product shot. This is a new original graphic, not a reproduction of the provided reference.
```

Referensi simulasi tali dan drag 3D. [Vercel](https://vercel.com/blog/building-an-interactive-3d-event-badge-with-react-three-fiber)
