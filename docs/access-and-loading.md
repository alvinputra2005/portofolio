# Public access and loading check

Checked on 14 December 2026 after a screenshot reported `ERR_NAME_NOT_RESOLVED`.

The production hostname is `alvin-portfolio-orpin.vercel.app`. The screenshot instead uses `alvin-portoflio-orpin.vercel.app`, with letters transposed. The production hostname resolves and returns HTTP 200. Before remediation, the screenshot hostname failed DNS resolution through the local resolver and returned a Vercel 404 through the HTTP test environment. System DNS settings were not changed.

One headless-browser sample against the production site before optimization:

| Viewport | TTFB | DOM ready | Load event | Resource transfer |
|---|---:|---:|---:|---:|
| 1440px | 129ms | 418ms | 599ms | 854,047 bytes |
| 390px | 163ms | 1683ms | 1756ms | 744,207 bytes |

These are individual measurements from this environment, not a guarantee for other networks or a controlled performance benchmark.

The tab icon contained a 256px lossless PNG embedded in SVG and transferred about 106KB. `scripts/generate-site-icons.mjs` now embeds a 128px WebP at quality 82 while retaining the same hero portrait, crop, background, and rounded SVG canvas. The SVG is 3,170 bytes, about 97% smaller. The Apple touch icon remains a 180px PNG.

Deployed as `dpl_3dMkifxsekd8A59vuuKQJBmkvCXW`. A subsequent sample transferred 750,162 bytes on desktop and 640,322 bytes on mobile, about 104KB less per fresh visit. Sample load events were 473ms and 366ms respectively; timing differences are network-sensitive and should not be interpreted as a controlled before/after speedup.

The transposed hostname `alvin-portoflio-orpin.vercel.app` was added to the existing Vercel project so it is public and follows production. Both hostnames return HTTP 200 and the actual portfolio HTML without authentication. Vercel's `domains inspect` command did not recognize access to this platform subdomain, despite `domains add` succeeding and both public HTTP checks passing. The canonical share link remains https://alvin-portfolio-orpin.vercel.app .
