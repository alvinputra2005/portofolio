# Vercel production deployment

Deployed and verified on 14 December 2026.

- Public production URL: https://alvin-portfolio-orpin.vercel.app
- Admin login: https://alvin-portfolio-orpin.vercel.app/alvin-ganteng/
- Vercel project: `alvin-4d1d/alvin-portfolio`
- Latest verified deployment: `dpl_3dPNw97J61hFZ3SFm67SgKDzwwTD`
- Application region: Singapore (`sin1`). Vercel manages HTTPS.

The local checkout is linked through ignored `.vercel/project.json`. Deployment used Vercel CLI 69.1.0 under the user's account. GitHub linking was not successful; this deployment uses local source files. Git pushes do not currently deploy automatically.

## Environment

Production and Preview have `DATABASE_URL`, `LOCAL_ADMIN_NO_AUTH=false`, `GEMINI_API_KEY`, and `GEMINI_MODEL`. Values were transferred via stdin, without writing secrets into command arguments or source files. Production uses the existing Neon database; local authentication bypass is unavailable in production.

## Upload compatibility

Admin uploads over 3 MiB use authenticated 2 MiB chunks. HMAC-signed upload metadata binds each operation to the authenticated admin, filename, MIME type, size, expiry, and random upload identifier. Each part must have exactly the expected size. Final assembly runs the same image/PDF validation as ordinary uploads. Completed and canceled parts are deleted; expired parts are removed when another upload begins. This uses the existing private media object table without a schema migration.

Media responses use a ReadableStream so original files larger than the default Vercel buffered response limit can still be downloaded. `.vercelignore` excludes local secret files, historical build artifacts, and original root-level documents/screenshots while including public assets and application icons.

## Validation

- Production build, TypeScript, targeted lint and all 23 unit tests pass.
- Local integration accepts a PDF over 6 MiB in parts, rejects altered tokens and incomplete uploads, and verifies the downloaded SHA-256.
- The public HTTPS site loads without Vercel authentication; live Neon content, requested experience/project order, project roles, credential dialogs, and portrait favicon are verified.
- No horizontal overflow at 1440, 768, 390, or 320px.
- Anonymous admin access redirects to login. Content and upload APIs return 401 without a session.
- A temporary production admin account verified login, upload of a PDF over 6 MiB, and an identical streamed download. The test account, session and media were removed afterward.

To deploy later changes from this checkout, run `npx vercel deploy --prod` with the user's authenticated CLI session. Review changes and run the checks before deploying. Never commit `.env.local`, `.vercel`, or credentials. Set environment variables before rebuilding; changes to environment variables apply to subsequent deployments.
