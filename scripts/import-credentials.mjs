import { execFileSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// Run again after updating source documents. Requires Poppler on PATH.
// Use --metadata-only to update descriptions, dates and logos without rendering PDFs.
// Use --only=<slug> to import one document while preserving the existing manifest.
const root = fileURLToPath(new URL("../", import.meta.url));
const credentialDetails = JSON.parse(await readFile(join(root, "src/data/credential-details.json"), "utf8"));
function withDetails(credential) {
  const categoryDetails = credential.kind === "activity" ? {
    issuer: "Workshop Elektro UM", year: "2025", logo: "/images/credential-logos/workshop-elektro-clean.png",
  } : {};
  return { ...credential, ...categoryDetails, ...credentialDetails[credential.id.replace(/^local-/, "")] };
}
const sources = [
  ["prestasi", "H049.pdf", "award", "iiice-2026-gold", "IIICe 2026 - Gold Award", "Universiti Tun Hussein Onn Malaysia", "2026"],
  ["Sertifikasi", "UI_UX Dunia Coding Course (1).pdf", "certificate", "dunia-coding-ui-ux", "UI/UX Design Course", "Dunia Coding"],
  ["Sertifikasi", "UI_UX Harisenin Course (1).pdf", "certificate", "harisenin-ui-ux", "UI/UX & Product Management Bootcamp", "harisenin.com", "2025"],
  ["prestasi", "1000x innovation challenge.pdf", "award", "1000x-innovation", "1000x Innovation Challenge"],
  ["prestasi", "Festival Kreativitas Mahasiwa Teknik Elektro dan Informatika (FESMARO) 2025).pdf", "award", "fesmaro-2025", "Festival Kreativitas Mahasiswa Teknik Elektro dan Informatika (FESMARO)", "", "2025"],
  ["prestasi", "Garuda Hacks 7.0 Certificate - Putu Alvin Mahendra Putra (2).pdf", "award", "garuda-hacks-7", "Garuda Hacks 7.0 - Most Unique Idea", "Garuda Hacks", "2026"],
  ["prestasi", "Geophoria Competition Undiksha.pdf", "award", "geophoria-undiksha", "Geophoria Competition", "Universitas Pendidikan Ganesha"],
  ["prestasi", "International Student Summit (ISS) by Sentosa Foundation.jpg", "award", "international-student-summit", "International Student Summit (ISS)", "Sentosa Foundation"],
  ["prestasi", "Lintas Ormawa_Kategori LKTI_Full Paper.pdf", "award", "lintas-ormawa-lkti", "Lintas Ormawa - LKTI Full Paper"],
  ["prestasi", "Lintas Ormawa_Kategori LKTI_Full Paper (1).pdf", "award", "lintas-ormawa-lkti-2", "Lintas Ormawa - LKTI Presentation"],
  ["prestasi", "Techpioneers Innovation Challenge 2024.pdf", "award", "techpioneers-2024", "Techpioneers Innovation Challenge", "", "2024"],
  ["prestasi", "Universitas Negeri Malang (2).pdf", "award", "universitas-negeri-malang", "Universitas Negeri Malang"],
  ["Kegiatan", "Workshop Artificial Intelligence.pdf", "activity", "workshop-ai", "Artificial Intelligence Workshop"],
  ...[1, 2, 4, 5, 6].map(number => ["Kegiatan", `Workshop at School ${number}.${number === 1 ? "png" : "pdf"}`, "activity", `workshop-school-${number}`, `Workshop at School ${number}`]),
  ["Kegiatan", "Workshop Game Development.pdf", "activity", "workshop-game-development", "Game Development Workshop"],
  ["Kegiatan", "Workshop Robotik.pdf", "activity", "workshop-robotics", "Robotics Workshop"],
];

if (process.argv.includes("--metadata-only")) {
  const manifestPath = join(root, "src/data/local-credentials.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  manifest.credentials = manifest.credentials.map(withDetails);
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Updated metadata for ${manifest.credentials.length} documents.`);
  process.exit(0);
}

const imageDir = join(root, "public/images/credentials");
const documentDir = join(root, "public/documents/credentials");
await mkdir(imageDir, { recursive: true });
await mkdir(documentDir, { recursive: true });
const temporary = await mkdtemp(join(tmpdir(), "portfolio-credentials-"));
const selectedSlug = process.argv.find(argument => argument.startsWith("--only="))?.slice(7);
if (selectedSlug && !sources.some(source => source[3] === selectedSlug)) throw new Error("Unknown credential slug.");
const existing = selectedSlug ? JSON.parse(await readFile(join(root, "src/data/local-credentials.json"), "utf8")) : null;
const credentials = (existing?.credentials ?? []).filter(item => item.id !== `local-${selectedSlug}`);
const images = { ...existing?.images };
for (const photo of existing?.credentials.find(item => item.id === `local-${selectedSlug}`)?.photos ?? []) delete images[photo];

try {
  for (const [folder, filename, kind, slug, title, issuer = "", year = ""] of sources) {
    if (selectedSlug && slug !== selectedSlug) continue;
    const source = join(root, folder, filename);
    const extension = extname(filename).toLowerCase();
    const document = `/documents/credentials/${slug}${extension}`;
    await copyFile(source, join(documentDir, `${slug}${extension}`));
    let pages;
    if (extension === ".pdf") {
      execFileSync("pdftoppm", ["-scale-to", "1800", "-png", source, join(temporary, slug)], { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
      pages = (await readdir(temporary)).filter(file => file.startsWith(`${slug}-`) && file.endsWith(".png"))
        .sort((a, b) => Number(basename(a, ".png").split("-").at(-1)) - Number(basename(b, ".png").split("-").at(-1)))
        .map(file => join(temporary, file));
    } else {
      pages = [source];
    }
    const photos = [];
    for (const [index, page] of pages.entries()) {
      const photo = `/images/credentials/${slug}-${index + 1}.webp`;
      const { data, info } = await sharp(await readFile(page)).rotate().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true }).webp({ quality: 90 }).toBuffer({ resolveWithObject: true });
      await writeFile(join(imageDir, `${slug}-${index + 1}.webp`), data);
      photos.push(photo);
      images[photo] = { width: info.width, height: info.height };
    }
    credentials.push(withDetails({ id: `local-${slug}`, kind, title, issuer, year, description: "", logo: null, photos, document, isPlaceholder: false }));
    console.log(`${folder}/${filename}: ${photos.length} page(s)`);
  }
  await writeFile(join(root, "src/data/local-credentials.json"), `${JSON.stringify({ credentials, images }, null, 2)}\n`);
} finally {
  if (!temporary.startsWith(join(tmpdir(), "portfolio-credentials-"))) throw new Error("Unexpected temporary directory");
  await rm(temporary, { recursive: true, force: true });
}
