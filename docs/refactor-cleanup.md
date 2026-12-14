# Cleanup and performance maintenance

Completed 14 December 2026. Existing visual designs and published content are preserved.

## Changes

- Removed the unreachable `ProjectArt` component. Removed 146 associated CSS rules only after confirming their class names are absent from the remaining TypeScript, TSX and JSON sources. This removes 12,201 bytes of uncompressed source CSS; it is not a measured page-load improvement.
- Extracted the credential dialog into `credential-detail.tsx`, dynamically imported only when a credential is opened. The gallery memoizes document filtering and date ordering instead of repeating it on unrelated state changes.
- Replaced render-time ref writes in the content manager and mockup editor with committed state/effect updates. Removed the redundant selected-node state update. Logo accent initialization now cancels stale asynchronous results and leaves edited/saved designs intact.
- Reorganized the media library into readable sections and prevents responses from an unmounted view from updating its state.
- Made mockup rendering depend on the actual primitive render inputs, including the screenshot aspect ratio. Canceled requests no longer perform an expensive device render after a newer request supersedes them. The renderer cache also distinguishes explicit aspect ratios.
- Kept Three.js vector mutation inside its imperative API, resolving the physics renderer's React immutability errors without changing strap motion.
- Added `npm run audit:unused`, `npm test`, and TypeScript checks for unused locals/parameters. The audit accounts for Next.js app routes, proxy conventions, scripts, tests, and root configuration entry points; its package candidates require manual review because tooling can use packages without a source import.
- Updated stale production UI assertions for Selected Projects, certificate pagination, stable certificate selection, gradient icons, and retired article badges. The hero test waits for its heavier tilt spring, rather than assuming it settles with the reflection opacity.

## Validation

- Production build succeeds.
- TypeScript succeeds, including unused locals and parameters.
- ESLint: zero errors, six existing warnings about native admin images and full navigation after authentication. Signed-image renewal and authentication behavior are retained.
- All 23 CMS, ordering/autosave and credential date-order tests pass.
- Production browser suite passes: four public viewport widths, additional navigation breakpoints, certificate carousel/filter/dialog/focus, CV download, animations/reduced motion, article links and 404s.
- Credential inset and full-width gradient footer action checks pass on desktop and mobile.
- Read-only admin smoke checks pass for project management, the media library, loading a saved desktop mockup, its Three.js device rendering, and preview zoom. The check waits for UI readiness rather than network idle because the library can load many media thumbnails.
- The unused-source audit reports no unreachable modules.

Source documents, CMS media, historical publications, and export assets were retained. No deployment or database content edits were performed by this cleanup. Load-time speedups have not been benchmarked; the concrete reductions are the removed CSS and deferred credential-detail code.
