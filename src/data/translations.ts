import { achievements, credentials, experiences, profile, projects, services, softwareProjects, type ProjectCategory } from "./portfolio";

export type Locale = "id" | "en";

export const messages = {
  id: {
    idCardFigure: "Kartu profil interaktif Alvin", idCardLabel: "Kartu profil Putu Alvin Mahendra Putra, bisa ditarik", idCardTag: "Portofolio", idCardHint: "Tarik kartunya, lalu lepaskan", idCardKeyboard: "Gunakan tombol panah untuk menggerakkan kartu, Enter atau Spasi untuk mengayunkan, dan Escape untuk mengembalikan posisi.",
    viewProjects: "Lihat Proyek",
    downloadCv: "Unduh CV",
    footerInviteTitle: "Mari Bekerja Sama", footerInviteDescription: "Punya ide proyek? Sedang mencari pengembang web freelance?", footerInviteNote: "Aku siap membantu, cukup kirimkan pesan.",
    contactMe: "Hubungi Aku", accessCv: "Akses CV", cvComing: "CV segera tersedia", cvComingDescription: "CV belum ditambahkan. Silakan kembali lagi untuk melihat versi terbaru.",
    home: "Kembali ke beranda", mainNav: "Navigasi utama", mobileNav: "Navigasi mobile", openMenu: "Buka menu", closeMenu: "Tutup menu", skip: "Langsung ke konten", closeDialog: "Tutup dialog",
    hello: "Halo, aku", viewProfile: "Lihat Profilku", hire: "Hubungi Aku", portraitAlt: "Foto profil", all: "Semua", disciplines: "Bidang kreatif",
    workLabel: "KARYA PILIHAN", workTitle: "Ide yang menjadi", workTitleMuted: "karya bermakna.", workIntro: "Ruang untuk ide, eksplorasi, dan karya.", workIntroSecond: "Setiap detail punya ceritanya sendiri.", filterLabel: "Filter kategori karya", explorations: "EKSPLORASI", viewProject: "Lihat detail", placeholderCaption: "Pilihan konsep sementara. Karya asli akan hadir di sini.",
    aboutLabel: "SEKILAS TENTANG AKU", aboutTitle: "Seorang pribadi.", aboutTitleSecond: "Sudut pandang.", aboutTitleAccent: "Sedikit berbeda.", photoLabel: "SOSOK DI BALIK KARYA", curiousNote: "Selalu ingin tahu.", designThinker: "Pemikir desain", curiousCreator: "Kreator penuh rasa ingin tahu", viewCv: "Lihat CV", getToKnow: "Kenalan lebih jauh",
    aboutBadge: "Tentang Aku", aboutQuestion: "Siapa", aboutSocial: "Profil Media Sosial", aboutStatsLabel: "Perjalanan dalam angka", aboutStatsComing: "Statistik akan segera diperbarui.", aboutProjects: "Proyek", aboutProjectsSecond: "selesai", aboutCompetitions: "Kompetisi", aboutCompetitionsSecond: "diikuti", aboutExperience: "Tahun", aboutExperienceSecond: "pengalaman", aboutSemester: "Semester", aboutSemesterSecond: "Teknik Informatika",
    servicesLabel: "PENCAPAIAN & KEAHLIAN", servicesTitle: "Beragam keahlian.", servicesTitleMuted: "Satu arah kreatif.", servicesIntro: "Dari ide pertama sampai sentuhan akhir.", servicesIntroSecond: "Mari buat sesuatu yang berarti.", ideaToExpression: "DARI IDE MENJADI KARYA",
    journeyLabel: "PERJALANAN KREATIF", journeyFirst: "Belajar.", journeySecond: "Berkarya.", journeyThird: "Bertumbuh.", journeyIntro: "Setiap kesempatan menjadi ruang", journeyIntroSecond: "untuk belajar dan berkembang.", experiencePlaceholder: "Ruang untuk perjalanan dan pengalamanmu.",
    experienceTitle: "Pengalaman", experiencePhoto: "Dokumentasi", experiencePhotoComing: "Foto segera hadir", experienceLogo: "Logo", experienceGallery: "Galeri pengalaman", experienceDetailsComing: "Dokumentasi dan detail pengalaman akan ditambahkan.",
    projectsTitle: "Proyek Terpilih", projectsGallery: "Galeri proyek", projectsComing: "Dokumentasi dan detail proyek akan ditambahkan.",
    credentialsTitle: "Sertifikasi & Dokumentasi", certificate: "Sertifikasi", award: "Prestasi", activity: "Kegiatan", credentialOriginal: "Buka dokumen asli", credentialPage: "Halaman", credentialOf: "dari", credentialsGallery: "Galeri sertifikasi dan dokumentasi", credentialsComing: "Dokumentasi dan detail akan ditambahkan.",
    credentialFilter: "Kategori dokumen", credentialCarousel: "karusel", credentialPrevious: "Kelompok dokumen sebelumnya", credentialNext: "Kelompok dokumen berikutnya", credentialView: "Lihat detail dokumen", credentialSelect: "Pilih dokumen", credentialChoose: "Pilih kelompok dokumen", credentialGoTo: "Ke kelompok dokumen", credentialDocumentComing: "Dokumen segera hadir",
    skillsTitle: "Tech Stack", skillsDuration: "Durasi penggunaan", skillsDummy: "Contoh durasi penggunaan; data akan disesuaikan dengan pengalaman sebenarnya.",
    frontendDescription: "Antarmuka web yang responsif dan interaktif.", backendDescription: "Logika aplikasi, layanan server, dan integrasi data.", aimlDescription: "Pengolahan data dan pengembangan model pembelajaran mesin.",
    achievementsTitle: "Pencapaian", achievementsGallery: "Galeri pencapaian", achievementsComing: "Dokumentasi dan detail pencapaian akan ditambahkan.",
    socialLabel: "DI BALIK PORTOFOLIO", socialTitle: "Mari tetap", socialTitleMuted: "terhubung.", socialIntro: "Ide, proses, dan hal menarik lainnya.", socialFollow: "Ikuti perjalanan kreatifku", socialComing: "Profil akan segera hadir", socialUnavailable: "profil belum ditambahkan",
    contactEyebrow: "HAL BAIK DIMULAI DARI SEBUAH PERCAKAPAN", contactIdea: "PUNYA IDE MENARIK?", contactFirst: "Yuk, buat", contactSecond: "sesuatu yang", contactAccent: "berarti.", openContact: "Buka informasi kontak", contactIntro: "Proyek baru, ide menarik, atau sekadar menyapa.", contactIntroSecond: "Aku senang mendengar ceritamu.", startConversation: "Mulai percakapan", footer: "Dibuat dengan sepenuh hati.", backTop: "Kembali ke atas",
    projectDetails: "Detail proyek", projectNote: "Ini adalah kartu konsep sementara. Visual dan cerita proyek asli akan ditambahkan di sini.", discussProject: "Diskusikan ide serupa", sayHello: "SAPA AKU", contactTitle: "Mari berkenalan", contactDialogIntro: "Kolaborasi yang baik dimulai dari percakapan yang sederhana.", sendEmail: "Kirim email", copyEmail: "Salin email", copied: "Tersalin", copiedAnnouncement: "Alamat email berhasil disalin.", contactComing: "Kontak segera tersedia", contactComingDescription: "Alamat email dan profil sosial akan ditambahkan. Sampai jumpa di percakapan berikutnya!", intention: "BERKARYA DENGAN TUJUAN.", artExploration: "EKSPLORASI KREATIF", artPlaceholder: "KONSEP SEMENTARA",
  },
  en: {
    idCardFigure: "Alvin's interactive profile card", idCardLabel: "Draggable profile card of Putu Alvin Mahendra Putra", idCardTag: "Portfolio", idCardHint: "Give it a pull, then let go", idCardKeyboard: "Use arrow keys to move the card, Enter or Space to swing it, and Escape to reset its position.",
    viewProjects: "View Projects",
    downloadCv: "Download CV",
    footerInviteTitle: "Let's Work Together", footerInviteDescription: "Have a project in mind? Looking for a freelance web developer?", footerInviteNote: "I'm just a message away.",
    contactMe: "Contact Me", accessCv: "Access CV", cvComing: "CV coming soon", cvComingDescription: "The CV has not been added yet. Please check back for the latest version.",
    home: "Back to home", mainNav: "Main navigation", mobileNav: "Mobile navigation", openMenu: "Open menu", closeMenu: "Close menu", skip: "Skip to content", closeDialog: "Close dialog",
    hello: "Hi, I'm", viewProfile: "See My Profile", hire: "Hire Me", portraitAlt: "Portrait of", all: "All", disciplines: "Creative disciplines",
    workLabel: "SELECTED WORK", workTitle: "Ideas made", workTitleMuted: "into something.", workIntro: "A space for ideas, exploration, and creativity.", workIntroSecond: "Every detail has a story to tell.", filterLabel: "Filter projects by category", explorations: "EXPLORATIONS", viewProject: "View details", placeholderCaption: "Concept placeholders for now. Original work is coming soon.",
    aboutLabel: "A LITTLE ABOUT ME", aboutTitle: "A person.", aboutTitleSecond: "A perspective.", aboutTitleAccent: "A little different.", photoLabel: "THE PERSON BEHIND THE WORK", curiousNote: "Always curious.", designThinker: "Design thinker", curiousCreator: "Curious creator", viewCv: "View CV", getToKnow: "Get to know me",
    aboutBadge: "About Me", aboutQuestion: "Who is", aboutSocial: "Social Profiles", aboutStatsLabel: "The journey in numbers", aboutStatsComing: "Statistics will be updated soon.", aboutProjects: "Projects", aboutProjectsSecond: "completed", aboutCompetitions: "Competitions", aboutCompetitionsSecond: "entered", aboutExperience: "Years of", aboutExperienceSecond: "experience", aboutSemester: "Semester", aboutSemesterSecond: "Informatics Engineering",
    servicesLabel: "ACHIEVEMENTS & SKILLS", servicesTitle: "Different skills.", servicesTitleMuted: "One creative direction.", servicesIntro: "From the first idea to the finishing touches.", servicesIntroSecond: "Let's make something meaningful.", ideaToExpression: "IDEA TO EXPRESSION",
    journeyLabel: "THE JOURNEY", journeyFirst: "Learning.", journeySecond: "Making.", journeyThird: "Growing.", journeyIntro: "Every opportunity is a space", journeyIntroSecond: "to learn and grow.", experiencePlaceholder: "A space for your journey and experience.",
    experienceTitle: "Experience", experiencePhoto: "Documentation", experiencePhotoComing: "Photo coming soon", experienceLogo: "Logo", experienceGallery: "Experience gallery", experienceDetailsComing: "Experience details and original photos will be added soon.",
    projectsTitle: "Selected Projects", projectsGallery: "Project gallery", projectsComing: "Project details and original photos will be added soon.",
    credentialsTitle: "Credentials & Recognition", certificate: "Certifications", award: "Achievements", activity: "Activities", credentialOriginal: "Open original document", credentialPage: "Page", credentialOf: "of", credentialsGallery: "Credentials and recognition gallery", credentialsComing: "Document details and original photos will be added soon.",
    credentialFilter: "Document categories", credentialCarousel: "carousel", credentialPrevious: "Previous documents", credentialNext: "Next documents", credentialView: "View document details", credentialSelect: "Select document", credentialChoose: "Choose a document group", credentialGoTo: "Go to document group", credentialDocumentComing: "Document coming soon",
    skillsTitle: "Tech Stack", skillsDuration: "Time using each tool", skillsDummy: "Sample durations; these will be updated to reflect actual experience.",
    frontendDescription: "Responsive, interactive web interfaces.", backendDescription: "Application logic, server services, and data integration.", aimlDescription: "Data processing and machine learning model development.",
    achievementsTitle: "Achievements", achievementsGallery: "Achievement gallery", achievementsComing: "Achievement details and original photos will be added soon.",
    socialLabel: "BEYOND THE PORTFOLIO", socialTitle: "Let's stay", socialTitleMuted: "connected.", socialIntro: "Ideas, process, and other interesting things.", socialFollow: "Follow my creative journey", socialComing: "Profile coming soon", socialUnavailable: "profile not added yet",
    contactEyebrow: "GOOD THINGS START WITH A CONVERSATION", contactIdea: "HAVE AN IDEA IN MIND?", contactFirst: "Let's make", contactSecond: "something", contactAccent: "great.", openContact: "Open contact information", contactIntro: "A new project, an interesting idea, or just a hello.", contactIntroSecond: "I'd love to hear your story.", startConversation: "Start a conversation", footer: "Crafted with intention.", backTop: "Back to top",
    projectDetails: "Project details", projectNote: "This is a concept placeholder. Original visuals and the project story will be added here.", discussProject: "Discuss a similar idea", sayHello: "SAY HELLO", contactTitle: "Let's get acquainted", contactDialogIntro: "A great collaboration starts with a simple conversation.", sendEmail: "Send email", copyEmail: "Copy email", copied: "Copied", copiedAnnouncement: "Email address copied.", contactComing: "Contact details coming soon", contactComingDescription: "Email and social profiles will be added soon. Looking forward to our next conversation!", intention: "DESIGNING WITH INTENTION.", artExploration: "CREATIVE EXPLORATION", artPlaceholder: "CONCEPT PLACEHOLDER",
  },
} as const;

export const navigationLabels = {
  id: { "#tentang": "Tentang", "#karya": "Proyek", "#pengalaman": "Pengalaman", "#proyek": "Proyek Terpilih", "#pencapaian": "Pencapaian", "#sertifikat": "Sertifikat", "#tech-stack": "Tech Stack", "#kontak": "Kontak" },
  en: { "#tentang": "About", "#karya": "Projects", "#pengalaman": "Experience", "#proyek": "Selected Projects", "#pencapaian": "Achievements", "#sertifikat": "Certificates", "#tech-stack": "Tech Stack", "#kontak": "Contact" },
} as const;

export function categoryLabel(category: ProjectCategory | "Semua", locale: Locale): string {
  if (locale === "id") return category;
  return { Semua: "All", "Desain Grafis": "Graphic Design", Video: "Video", Fotografi: "Photography", Digital: "Digital" }[category];
}

const englishDescriptions: Record<string, string> = {
  "brand-identity": "A visual identity concept with simple shapes, bold colors, and a consistent character. A placeholder for your branding work.",
  "editorial-design": "Exploring typography, composition, and rhythm in editorial design. A placeholder for your posters or publications.",
  "visual-storytelling": "A visual story told through movement, sound, and detail. A placeholder for your showreel or video projects.",
  photography: "A space to capture atmosphere, light, and meaningful little moments. A placeholder for your photography collection.",
  "digital-experience": "A digital experience concept connecting visuals and functionality. A placeholder for your websites or interface designs.",
  "social-content": "A social content concept with a recognizable visual language. A placeholder for your campaigns or digital content.",
};

const englishServices = [
  { title: "Graphic Design", description: "Visual identities, posters, and compositions that give every idea its own character." },
  { title: "Content & Video", description: "Stories shaped through visual content, editing, and purposeful motion." },
  { title: "Photography", description: "Exploring light, perspective, and detail to tell stories through images." },
  { title: "Digital Experiences", description: "Interfaces and web experiences designed to be intuitive and memorable." },
];

const englishExperiences = [
  { period: "4 months", role: "Information Systems Teaching Assistant", company: "Universitas Negeri Malang", description: "Assisting with Information Systems practical classes and helping students implement database designs as information systems that address real problems.", type: "Information Systems Teaching Assistant" },
  { period: "4 months", role: "Database Teaching Assistant", company: "Universitas Negeri Malang", description: "Assisting with Database practical classes and helping students understand the material and complete database exercises.", type: "Database Teaching Assistant" },
  { period: "4 months", role: "Programming Algorithms Teaching Assistant", company: "Universitas Negeri Malang", description: "Assisting with Programming Algorithms practical classes and helping students understand program logic and apply it in programming exercises.", type: "Programming Algorithms Teaching Assistant" },
];

const englishAchievements = [
  { category: "Copyright", title: "Registered work title", year: "Registration year", role: "Registration number / your role", description: "A space for your registered copyrighted works. Add the work title, registration number, your role, and supporting documentation." },
  { category: "Competencies", title: "Competency or certification name", year: "Year obtained", role: "Your field / competency level", description: "A space for your competencies and certifications. Share your skills, how you developed them, and supporting documentation." },
  { category: "Organization", title: "Organization or activity name", year: "Activity year", role: "Your role / contribution", description: "A space for your organizational achievements. Describe your contribution, responsibilities, and the impact you made with the team." },
];

const englishSoftwareProjects = [
  { title: "SaaS application name", year: "Development year", role: "Your role in the project", description: "A space for your Software as a Service project. Describe user needs, key features, the technologies used, and your contribution to the application." },
  { title: "SCM system name", year: "Development year", role: "Your role in the project", description: "A space for your Supply Chain Management project. Share your solution for managing supply chains, inventory or distribution, and your contribution to the system." },
  { title: "ERP system name", year: "Development year", role: "Your role in the project", description: "A space for your Enterprise Resource Planning project. Describe the business processes integrated, the modules developed, and your contribution to the system." },
];

const englishCredentials = [
  { title: "Certificate or training name", issuer: "Issuing institution", year: "Year obtained", description: "A space for your learning and training certificates. Add the subject studied, the issuing institution, and your certificate documentation." },
  { title: "Award name", issuer: "Award organizer", year: "Year obtained", description: "A space for the awards you have earned. Describe the award category, the work or contribution recognized, and documentation of the occasion." },
];

export function getLocalizedPortfolio(locale: Locale) {
  return {
    profile: locale === "id" ? profile : {
      ...profile,
      about: [
        "I'm an Informatics Engineering student at Universitas Negeri Malang with UX research training from Harisenin. I turn research findings into testable prototypes with Figma, FigJam, and Framer, then build responsive interfaces with React and Next.js. I've contributed to 4 UI/UX projects and 6 web applications, and I'm expanding my back-end skills with PostgreSQL and NoSQL.",
      ],
    },
    projects: locale === "id" ? projects : projects.map(project => ({ ...project, description: englishDescriptions[project.id] ?? project.description })),
    services: locale === "id" ? services : services.map((service, index) => ({ ...service, ...englishServices[index] })),
    experiences: locale === "id" ? experiences : experiences.map((experience, index) => ({ ...experience, ...englishExperiences[index] })),
    achievements: locale === "id" ? achievements : achievements.map((achievement, index) => ({ ...achievement, ...englishAchievements[index] })),
    softwareProjects: locale === "id" ? softwareProjects : softwareProjects.map((project, index) => ({ ...project, ...englishSoftwareProjects[index] })),
    credentials: locale === "id" ? credentials : credentials.map((credential, index) => ({ ...credential, ...englishCredentials[index] })),
  };
}
