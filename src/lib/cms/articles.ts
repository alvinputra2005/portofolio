import {localized, projectDisplayName, projectDisplayYear, type Publication} from "./model";

export const articleSections = {
  pengalaman: {kind: "experience", label: {id: "Pengalaman", en: "Experience"}},
  proyek: {kind: "project", label: {id: "Proyek Terpilih", en: "Selected Projects"}},
  pencapaian: {kind: "achievement", label: {id: "Pencapaian", en: "Achievements"}},
} as const;

export type ArticleSection = keyof typeof articleSections;
type Locale = "id" | "en";
type DetailField = "detailContext" | "detailContribution" | "detailOutcome";

export function isArticleSection(section: string): section is ArticleSection {
  return Object.hasOwn(articleSections, section);
}

export function articleHref(section: ArticleSection, id?: string) {
  return id === undefined ? `/${section}/` : `/${section}/${encodeURIComponent(id)}/`;
}

export const articleCopy = {
  id: {
    viewDetails: "Lihat detail", allExperience: "Lihat semua pengalaman", allProjects: "Lihat semua proyek", allAchievements: "Lihat semua pencapaian",
    breadcrumb: "Jejak navigasi", home: "Beranda", example: "Contoh", summary: "Ringkasan",
    facts: "Informasi", company: "Instansi", role: "Peran", period: "Periode", category: "Kategori",
    year: "Tahun", projectType: "Jenis proyek", gallery: "Dokumentasi", application: "Buka proyek", repository: "Repositori",
    backToList: "Kembali ke daftar", empty: "Belum ada entri yang dipublikasikan.",
    detailContext: "Latar belakang", detailContribution: "Proses dan kontribusi", detailOutcome: "Hasil",
  },
  en: {
    viewDetails: "View details", allExperience: "View all experience", allProjects: "View all projects", allAchievements: "View all achievements",
    breadcrumb: "Breadcrumb", home: "Home", example: "Example", summary: "Overview",
    facts: "At a glance", company: "Organization", role: "Role", period: "Period", category: "Category",
    year: "Year", projectType: "Project type", gallery: "Documentation", application: "Open project", repository: "Repository",
    backToList: "Back to the list", empty: "No entries have been published yet.",
    detailContext: "Background", detailContribution: "Process and contribution", detailOutcome: "Outcome",
  },
} as const;

const legacyProjectTypes = new Map([
  ["team project", { id: "Proyek tim", en: "Team Project" }],
  ["proyek tim", { id: "Proyek tim", en: "Team Project" }],
  ["personal project", { id: "Proyek pribadi", en: "Personal Project" }],
  ["proyek pribadi", { id: "Proyek pribadi", en: "Personal Project" }],
  ["individual project", { id: "Proyek individu", en: "Individual Project" }],
  ["proyek individu", { id: "Proyek individu", en: "Individual Project" }],
]);

const fields = ["detailContext", "detailContribution", "detailOutcome"] as const;
const exampleDetails: Record<"project" | "achievement", Record<Locale, Record<DetailField, string>>> = {
  project: {
    id: {
      detailContext: "Sebuah tim operasional mencatat pekerjaan di beberapa spreadsheet. Mereka membutuhkan satu tempat untuk melihat status pekerjaan dan mengetahui siapa yang bertanggung jawab.",
      detailContribution: "Contoh prosesnya dimulai dengan memetakan alur kerja pengguna. Setelah itu, buat prototipe halaman daftar dan detail, lalu uji apakah pengguna bisa menemukan status pekerjaan tanpa bertanya kepada tim lain.",
      detailOutcome: "Hasil yang bisa ditampilkan adalah prototipe, tangkapan layar alur utama, dan temuan pengujian yang membantu menentukan revisi berikutnya.",
    },
    en: {
      detailContext: "An operations team tracks work across several spreadsheets. They need one place to check progress and see who owns each task.",
      detailContribution: "A sample process starts with mapping the user workflow. Prototype the list and detail screens, then test whether users can check a task's status without asking another team.",
      detailOutcome: "A write-up could include the prototype, screenshots of the main workflow, and usability findings that inform the next revision.",
    },
  },
  achievement: {
    id: {
      detailContext: "Dalam contoh ini, sebuah tim mahasiswa menyiapkan prototipe aplikasi untuk dipresentasikan pada pameran kampus. Penilaian mencakup kejelasan masalah, kegunaan prototipe, dan cara tim menjelaskan prosesnya.",
      detailContribution: "Perancang antarmuka dalam tim menyusun alur demo dan menyiapkan dokumentasi. Setelah latihan presentasi, tim merapikan penjelasan bagian yang masih membingungkan bagi penonton.",
      detailOutcome: "Dokumentasi akhir berisi tautan prototipe, ringkasan umpan balik, dan foto presentasi. Bukti penghargaan atau sertifikat dapat disertakan jika tersedia.",
    },
    en: {
      detailContext: "In this example, a student team prepares an app prototype for a campus showcase. The assessment covers how clearly the team defines the problem, how usable the prototype is, and how well they explain their process.",
      detailContribution: "The team's interface designer prepares the demo flow and supporting documentation. After rehearsing, the team rewrites the parts of the presentation that viewers found confusing.",
      detailOutcome: "The final documentation includes a prototype link, a summary of feedback, and presentation photos. Award records or certificates can be included when available.",
    },
  },
};

export function articleFromPublication(row: Publication, section: ArticleSection, locale: Locale) {
  const data = localized(row.payload, locale);
  const text = (key: string) => typeof data[key] === "string" ? data[key].trim() : "";
  const experience = section === "pengalaman";
  const isExample = data.isPlaceholder === true;
  const copy = articleCopy[locale];
  const storedTitle = text(experience ? "role" : "title");
  const title = section === "proyek" ? projectDisplayName(row.id, storedTitle) : storedTitle;
  const year = section === "proyek" ? projectDisplayYear(row.id, text("year")) : text("year");
  const role = text("role");
  // Older project entries can store the project type alongside the role.
  const roleParts = role.split("·").map(part => part.trim()).filter(Boolean);
  const legacyType = roleParts.map(part => legacyProjectTypes.get(part.toLowerCase())).find(Boolean);
  const projectRole = roleParts.filter(part => !legacyProjectTypes.has(part.toLowerCase())).join(", ");
  const facts = experience
    ? [[copy.company, text("company")], [copy.period, text("period")]]
    : section === "proyek"
      ? [[copy.year, year], [copy.role, projectRole], [copy.projectType, text("projectType") || legacyType?.[locale] || ""]]
      : [[copy.category, text("category")], [copy.year, year], [copy.role, role]];
  const photos = experience ? [text("photo")] : Array.isArray(data.photos) ? data.photos : [];
  const examples = isExample && !experience ? exampleDetails[section === "proyek" ? "project" : "achievement"][locale] : undefined;
  const hasDetails = fields.some(field => text(field));
  const sections = fields.flatMap(field => {
    const content = hasDetails ? text(field) : examples?.[field] ?? "";
    return content ? [{id: field, title: copy[field], content}] : [];
  });
  const description = text("description");
  return {
    title, description, facts: facts.filter(([, value]) => value), isExample, sections,
    photos: [...new Set(photos.filter((photo): photo is string => typeof photo === "string" && photo.length > 0))],
    logo: text("logo"), caption: text("caption"),
    links: section === "proyek" ? [
      {label: copy.application, href: text("url")},
      {label: copy.repository, href: text("repository")},
    ].filter(link => /^https?:\/\//i.test(link.href)) : [],
  };
}
