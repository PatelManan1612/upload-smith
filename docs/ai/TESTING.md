# TESTING.md — Verification guidance

The repository currently has **no test suite and no `npm test` script** by explicit request. `tests/` and `QA-VERIFICATION.md` were removed as generated QA artifacts. The Playground (`website/src/app/playground/`, `website/src/app/api/playground/`, `website/public/playground-assets/`, `playground/`) is a **user-facing feature** and must be kept.

Quick playground check: `node playground/smoke.mjs` (verifies local single/multiple/partial/url execution and cloud config validation previews).

## Required checks after any change

```bash
npm run build
npx tsc -p tsconfig.esm.json --noEmit
npx tsc -p tsconfig.cjs.json --noEmit
node -e "const p=require('./dist/cjs/index.js'); console.log(Object.keys(p).sort())"
node --input-type=module -e "import * as p from './dist/esm/index.js'; console.log(Object.keys(p).sort())"
```

For `website/` changes:

```bash
npm run lint
npm run build
```

## Manual smoke checks

1. Local single upload: POST multipart field `file` to `uploader.single()`, verify `req.file.path`, `size`, `filename`.
2. Validation: send disallowed extension -> `INVALID_FILE_EXTENSION` (400); oversized file -> `FILE_SIZE_EXCEEDED` (413); empty multipart -> `NO_FILE_UPLOADED` (400).
3. `multiple()` + `partialUpload`: send one valid and one invalid file; verify `req.files` holds only valid files and `req.rejectedFiles` has a reason.
4. Compression: `compressImage: true` with jpg/png/webp/gif/tiff; verify `-compressed.<ext>`, reduced `size`, preserved format in `mimetype`, and single file on disk.
5. URL import: `POST /import` JSON `{ "url": "..." }` calling `downloadFromUrl(req.body.url, uploader.config)`; verify `{ filename, path, size, mimetype, originalUrl, finalUrl }` and no cloud fields even when `cloudStorage.enabled`.
6. Cloud providers: use real credentials or local emulators for AWS S3 / Azure / GCS / Cloudinary / FTP / SFTP. Verify provider key validation, `uploadPath`, `keepLocalCopy`, `useCdn`, rollback on error, and SFTP `privateKey` as a file path.
7. Cleanup: return `res.status(400)` from a controller after upload; verify local file and tracked cloud objects are deleted. Verify `cleanupOnError: false` keeps them.

## Platform caveats

- Windows file locks: deleting or replacing a file immediately after Sharp reads it can throw `EBUSY`; `src/compress.ts` reads into a Buffer and writes a new file before unlinking to avoid this.
- Sharp GIF/TIFF: output format matches the extension, but quality handling is format-specific.
- Domain checks in `downloadFromUrl` are exact or subdomain matches; blocked domains take priority over allowed domains.
- URL filename sanitization does not URL-decode percent escapes (`%20` -> `_20`).
- Live cloud credentials were never available during prior QA; provider verification used local mock servers and SDK mocks.

## Prior verification history (before cleanup)

Before the test artifacts were removed, an integration suite passed 76/76 checks covering local uploads, validation, folder organization, partial uploads, compression (including PNG/WebP/GIF/TIFF format preservation), fractional size limits, cleanup hooks, URL download security/redirects/timeouts, all six cloud provider paths, docs-contract checks, and website snippet execution. Website ESLint and `next build` also passed. This history is informational; the checks must be recreated if automated testing is reintroduced.
