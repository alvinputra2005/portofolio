# Sukomulyo desktop mockup and portrait icon

Updated 14 December 2026 from the supplied `Website sukomulyo.png` (1905 × 954) and `Website sukomulyo 2.png` (1893 × 990). Originals are preserved in `public/images/projects/sukomulyo/home.png` and `news.png`.

The existing `project-erp` entry has an editable browser mockup with two desktop screens. Each screenshot node stores its native `screenAspect`. The renderer adjusts the device body, browser texture, and export canvas to that ratio. Existing designs without this optional field keep their original proportions. The layout uses the existing blue showcase template with the city header and dot overlay.

The cover was exported through the mockup editor at 4800 × 4800 and attached to the project's published gallery. `cover-hd.png` preserves this export; `cover.webp` is a 1440px public preview matched to the original media hash in `src/data/bundled-media.json`. Public checks cover the project detail at 1440, 768, 390, and 320px, without horizontal overflow or browser runtime errors.

The tab icon uses the same portrait as the public hero, `public/images/alvin-hero-framed.webp`, cropped to the face (left 220, top 0, 450 × 450), with 16px padding and a light blue background. Run `node scripts/generate-site-icons.mjs` to regenerate it. The 256px portrait is embedded in `src/app/icon.svg`; `src/app/apple-icon.png` supplies the 180px Apple touch icon. The Next.js icon route and returned embedded portrait were verified.

The revised mockup uses the village header option with green accent `#526940`, background photo opacity 20%, and crop position 55. The supplied home screenshot contains an 8px browser scrollbar on its right edge. `home-edge-clean.png` removes only that strip (1897 × 954); the front device uses the corrected aspect ratio. The original `home.png` is retained.

The footer now explains the website: “A village information website bringing together Sukomulyo's profile, local news, statistics, photo galleries, and public service information.” These features are visible in the supplied screenshots; the copy makes no claims about measured impact or implementation contributions.

The built-in imagegen tool generated the illustrative village header, saved in the project as `public/images/mockup/village-sukomulyo.webp` with transparency disabled. It depicts a general East Java village, not a verified photograph of Sukomulyo. Prompt:

> Use case: photorealistic-natural. Create a wide panoramic photographic background, approximately 3:1, for the header of an Indonesian village government website portfolio mockup. A peaceful rural village in East Java: clusters of modest tiled-roof houses among lush trees, cultivated green fields, a small village road, gentle forested hills in the distance, soft morning daylight. A coherent natural documentary photograph, elevated viewpoint, houses and fields recognizable in a shallow horizontal crop across the full width. Muted natural greens, realistic textures, no skyscrapers, no city skyline, no people close up, no logos, readable text, signage or watermark. This is an illustrative village scene, not a claim to depict the actual Sukomulyo village. Do not add a graphic overlay, frame, mockup, gradients, captions, or typography.
