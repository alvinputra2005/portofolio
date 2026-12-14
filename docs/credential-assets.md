# Credential logos and metadata

- `prestasi/H049.pdf` is the Gold Award certificate for the International Innovation & Invention Competition 2026 (IIICe2026), awarded on 5 August 2026 by Universiti Tun Hussein Onn Malaysia. The project is Sustainable Waste Management System Based on Integrated Risk Assessment and System Dynamics for Net Landfill Load Forecasting at Butus Landfill. It is displayed as `IIICe 2026 - Gold Award`, with August 2026 as its card date. The UTHM emblem (`uthm-transparent.svg`) uses the original embedded logo and its original luminance mask extracted from H049.pdf through Poppler SVG export. Its native SVG crop shows only the crest; the original mask removes the certificate background and preserves the emblem artwork. No logo redraw or generated artwork is used. The original PDF is copied intact, including its form structure, to `public/documents/credentials/iiice-2026-gold.pdf`.
- Reimport this document with `node scripts/import-credentials.mjs --only=iiice-2026-gold`, then run `node scripts/measure-credential-borders.mjs`. The targeted import preserves the other documents. The gallery now contains 20 documents and 21 pages.

- Dunia Coding: current company mark from [Dunia Coding on LinkedIn](https://www.linkedin.com/company/duniacoding/), saved as `public/images/credential-logos/dunia-coding.jpg`. The card enlarges the image within an unclipped logo area so its visible mark balances the Rise logo.
- Harisenin: Rise logo embedded in page 3 of the official [Professional Freelancer guidebook](https://cdn.harisenin.com/hms/portfolio/8bd2a1a4b914c09a42360b9c48fc8664.pdf), saved as `public/images/credential-logos/harisenin-rise.png`. The circular display follows the logo outline.
- January 2025 comes from the Dunia Coding certificate's 18–21 January 2025 course dates. October 2025 comes from the Harisenin certificate dated 28 October 2025; the five-month duration is stated on the transcript. No start month is inferred from that duration.

Additional logo sources:

- UM, Garuda Hacks 7.0, and APTIKOMFEST reuse the logo assets already bundled in `public/images/`.
- Marvin Foundation uses its official [website logo](https://www.marvinfoundation.org/img/logo_blue.png).
- Undiksha uses the official [university CDN logo](https://cdn.undiksha.ac.id/wp-content/uploads/2021/10/27162009/logo-undiksha.png).
- Sentosa Foundation uses the profile image from its [official Linktree](https://linktr.ee/elbajoessaycompetition3). The displayed asset is `public/images/credential-logos/sentosa-foundation-white.png`, cleaned with the built-in imagegen tool to replace the collage with a solid white background; the source JPEG is preserved.
- Workshop Elektro UM uses `public/images/credential-logos/workshop-elektro-clean.png`, a transparent asset cleaned from the supplied AI workshop certificate with the built-in imagegen tool. The certificate is preserved; its pale green line pattern is not included in the logo asset.

Dates follow the event dates printed in the certificates, rather than a later signing date. Geophoria spans November–December 2024; APTIKOMFEST spans September–October 2026.

Each gallery category sorts newest to oldest after combining bundled and CMS documents. Date ranges use their final month/year; equal dates keep their prior order, and undated records appear last. Display dates and original documents are preserved.

`src/data/credential-details.json` preserves the organizers, logos, dates, and descriptions when regenerating the document manifest. Run `node scripts/import-credentials.mjs --metadata-only` after changing those details. Card previews follow each first page's original ratio, and every page of a document stays together in View Details.

Long card titles use the optional `cardTitle` field and a two-line display limit. Full titles remain in the detail dialog and the card title tooltip.

Preview framing uses `src/data/credential-preview-bounds.json` to hide only blank white edge rows and columns. Run `node scripts/measure-credential-borders.mjs` after regenerating the previews. This changes the CSS preview frame; source images, PDF pages, and View Details remain complete.

Public media that also ships locally is matched by the original byte length and SHA-256 in `src/data/bundled-media.json`. The WaspadAI cover maps to a 68 KB WebP copy of the public image variant in `public/images/projects/waspadai-cover.webp`. Replacing an upload with different bytes automatically uses its CMS URL instead. Other CMS cover images request the 960px variant; project logos request 128px. Successful public variants up to 1 MB are cached for five minutes with at most 32 entries; private media is excluded.

Workshop logo cleanup used the built-in imagegen tool with transparency enabled and this prompt:

> Use case: background-extraction. Edit target: the small Workshop Elektro UM emblem at the top left of the supplied certificate: it is the FOURTH emblem from the left, the downward-pointing red and navy triangle with a yellow lightning bolt and tiny yellow UM at the bottom, around 19–24% of the image width and 3–8% of its height. Extract ONLY that existing Workshop Elektro emblem as a separate clean logo asset. Remove the pale mint curving lines, paper, certificate background and ALL other logos/text. Preserve the original triangular silhouette, red outer edging, navy/purple fields, gray/black angular letterforms, central yellow lightning bolt, and yellow UM lettering. Do not redesign or add anything. Flat faithful artwork, sharp edges, logo centered and filling about 88% of a square canvas, with a genuinely transparent background and modest clear padding. No white rectangle, certificate fragments, curves, decorative lines, shadows, glow, texture, or watermark. This is a clean cutout of the existing logo for display at 50 pixels in a portfolio.

Sentosa cleanup used the built-in imagegen tool with transparency disabled and this prompt:

> Use case: precise-object-edit. Edit target: the attached Sentosa Foundation logo. Replace only the faded collage background with pure solid white (#FFFFFF), including all negative space between letters and around the figure. Keep the existing blue gradient human figure, its curves and proportions, and the exact curved text "SENTOSA FOUNDATION" unchanged. Preserve the logo layout and scale in a square canvas. Crisp clean edges, no collage, no shadows, no texture, no extra text, no redesign. Intended use: small organizer logo in a portfolio.
