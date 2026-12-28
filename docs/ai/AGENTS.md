# AGENTS.md — AI entry point for upload-smith

Start here before editing any file in this repository. Companion docs in this folder: `ARCHITECTURE.md`, `API.md`, `TESTING.md`, `DOCUMENTATION-STATUS.md`.

## Project identity

- Package: `upload-smith` v`2.1.1`, dual ESM/CJS TypeScript library, `"type": "module"`, Node + Express 5 middleware built on Multer 2.
- Purpose: Express file upload middleware with validation, local disk organization, Sharp image compression, partial uploads, automatic cleanup, URL-to-disk downloads, and optional cloud upload to AWS S3, Azure Blob, GCS, Cloudinary, FTP, SFTP.
- Repository root: `D:\Personal\upload-smith` (works on Windows; be careful with path separators and file deletion races).
- Public documentation: `Readme.md`, `Changelog.md`, `website/` (Next.js 16 marketing/docs site).

## Canonical commands

```bash
npm run build                 # clean + tsc ESM + tsc CJS + dist/cjs/package.json
npx tsc -p tsconfig.esm.json --noEmit
npx tsc -p tsconfig.cjs.json --noEmit
```

From `website/`:

```bash
npm run lint                  # eslint
npm run build                 # next build (Turbopack)
```

There is intentionally no `npm test` script and no `tests/` directory; automated test/QA artifacts were removed by request. The **Playground is a user-facing feature**, not a test artifact: `website/src/app/playground/`, `website/src/app/api/playground/`, `website/public/playground-assets/`, and `playground/`. See `TESTING.md` for verification strategies.

## Non-negotiable API contract (source of truth: `src/`)

- `createUploader(config)` returns exactly `{ single, multiple, config, cloudStorage }` (`src/uploader.ts:244`). There is no `array()` or `urlUpload()` method.
- `single()` calls `upload.single(fieldName)`; `multiple()` calls `upload.array(fieldName, maxFiles)`.
- URL downloads are a standalone function: `downloadFromUrl(urlString, uploaderConfig)` (`src/urlUpload.ts:40`). It writes to local disk and **ignores `cloudStorage`**. Never document `cloudUrl` / `publicUrl` on its result.
- Cloud settings live under provider keys on `cloudStorage`: `aws`, `azure`, `gcs`, `cloudinary`, `sftp`, `ftp`. There is no `cloudStorage.config` object.
- Cloud path uses `cloudStorage.uploadPath`; Cloudinary uses its own `cloudinary.folder`; Azure/GCS/AWS have their own container/bucket fields.
- `cloudStorage.keepLocalCopy` (default `false`) controls whether the Multer temp file survives the cloud upload. Cloud uploads always use a local temporary file first; `directUpload` is declared in `src/types.ts` but unused.
- `cloudStorage.publicUrl` and `cloudStorage.directUpload` exist in `src/types.ts` but are not implemented. Legacy `cloudStorage.publicAccess`, `folder`, `cdnUrl`, and cloud-level `cleanupOnError` are not implemented; top-level `cleanupOnError` is the real option.
- `sftp.privateKey` is a **path to a key file** (`fs.readFileSync(this.config.privateKey)`), not PEM contents.
- Error codes/statuses come from `UPLOAD_ERRORS` in `src/error.ts:3`. Use `CLOUD_STORAGE_UPLOAD_ERROR` (500), `TOO_MANY_REDIRECTS` (400), `HTTP_ERROR` (400), `NETWORK_ERROR` (500). `CLOUD_UPLOAD_ERROR`, `CLOUD_DELETE_ERROR`, `INVALID_CLOUD_CONFIG` do not exist.
- Compression (`src/compress.ts`) preserves the original format for `jpg`, `jpeg`, `png`, `webp`, `gif`, `tiff`, `tif`; writes `-compressed.<ext>`; updates `file.size` and `file.mimetype`; reads input into memory before replacing the original to avoid Windows `EBUSY`.
- `sizeConfig.defaultMB` supports fractional MB; global Multer limit is `Math.floor(defaultMB * 1024 * 1024) + 1` (`src/uploader.ts:93`) and per-extension/custom checks use `limit * 1024 * 1024`.
- `filename(req, file)` receives an empty null-prototype `req.body` because Multer has not parsed form fields yet.

## Directory map

| Path | Role |
| --- | --- |
| `src/index.ts` | Barrel export for all public APIs |
| `src/uploader.ts` | `createUploader`, middleware wrap, cleanup hooks |
| `src/urlUpload.ts` | `downloadFromUrl`, redirect/stream/size logic |
| `src/cloudStorage.ts` | `CloudStorageService`, provider factory, upload tracking |
| `src/external-storage-services/` | One provider class per backend (aws, azure, gcs, cloudinary, ftp, sftp) |
| `src/validators.ts` | Config, extension, URL, domain, and filename validation |
| `src/helpers.ts` | Path/size resolution, Multer error mapping |
| `src/compress.ts` | Sharp compression |
| `src/cleanup.ts` | `cleanupFile`, `cleanupFiles` |
| `src/error.ts` | `UPLOAD_ERRORS` and `UploadError` subclasses |
| `src/types.ts` | TypeScript interfaces and `req.rejectedFiles` augmentation |
| `dist/` | Build output (`esm/`, `cjs/`, `types/`); generated, do not hand-edit |
| `website/` | Next.js site; code samples in `website/src/components/DynamicCodeBlock.tsx` |
| `website/src/app/playground/` | User-facing interactive playground UI |
| `website/src/app/api/playground/` | Playground API route and config/runner logic |
| `website/public/playground-assets/` | Downloadable sample files for the playground |
| `playground/` | Standalone Node CLI runner/smoke script sharing the website runner |
| `docs/ai/` | This AI context folder |

## Working conventions

- Do not add code comments unless explicitly asked.
- Match existing TypeScript style (2-space indent, double quotes, `.js` import extensions in `src/`).
- Use exact file paths and `file:line` references when describing code.
- Before documenting a feature, read the implementation. If docs and code disagree, fix the docs unless the user asks to change behavior.
- Keep `Readme.md`, `Changelog.md`, and `website/src/components/DynamicCodeBlock.tsx` consistent with `src/`.
- Never log secrets or provider credentials; read them from `process.env`.
- No commits unless explicitly requested.
