# DOCUMENTATION-STATUS.md — Doc surfaces, alignment, and known caveats

## Surfaces

| File | Audience | Status |
| --- | --- | --- |
| `Readme.md` | Package users | Aligned with `src/` v2.1.0: provider-key cloud config, `uploader.single()`/`multiple()`, `downloadFromUrl`, error table, compression, fractional MB |
| `Changelog.md` | Release history + migration | Top correction note added; historical snippets updated to provider keys and real options |
| `website/src/components/DynamicCodeBlock.tsx` | Website visitors | All 7 examples are standalone, use `express`, `const app = express()`, real API calls, `express.json()` for URL import |
| `website/src/components/Features.tsx` | Website visitors | Compression and URL import wording aligned |
| `website/src/components/StorageModes.tsx` | Website visitors | Cloud Only wording describes temp local file |
| `website/src/components/Providers.tsx` | Website visitors | Provider-switch wording aligned |
| `website/src/app/playground/page.tsx` | Website visitors | Interactive config builder + live local/URL runs, cloud config preview |
| `website/src/app/api/playground/` | Website runtime | POST `/api/playground` using `runner.mjs`; local/URL execute via root `dist/cjs`, cloud providers validate without live calls |
| `website/public/playground-assets/` | Website visitors | Sample `txt`, `csv`, `json`, `png` files |
| `playground/` | Local users/developers | `run-case.mjs` and `smoke.mjs` CLI wrappers around the playground runner |
| `docs/ai/*` | AI assistants | Canonical context: `AGENTS.md`, `ARCHITECTURE.md`, `API.md`, `TESTING.md`, this file |

## Aligned behaviors

- Exports: `createUploader`, `downloadFromUrl`, `asyncHandler`, `cleanupFile(s)`, `CloudStorageService`, `createCloudStorageService`, `uploadToCloud`, `deleteFromCloud`, `UPLOAD_ERRORS`, error classes.
- Cloud config uses `cloudStorage.<provider>` keys; `uploadPath` for cloud destination; `keepLocalCopy` (default `false`), `useCdn`, `metadata`.
- URL downloads are local-only and return `{ filename, path, size, mimetype, originalUrl, finalUrl }`.
- Compression preserves `jpg`, `jpeg`, `png`, `webp`, `gif`, `tiff`, `tif`; updates `size` and `mimetype`; leaves one file on disk.
- Fractional `sizeConfig.defaultMB` supported; limits enforced in whole bytes.
- Error table matches `UPLOAD_ERRORS` codes and statuses.

## Known caveats / traps for AI

1. `src/types.ts` declares `directUpload?: boolean` and `cloudStorage.publicUrl?: boolean` but neither is implemented. `publicAccess`, `folder`, `cdnUrl`, and cloud-level `cleanupOnError` on `cloudStorage` are not implemented; top-level `cleanupOnError` is real.
2. `GcsConfig.apiEndpoint` is declared but not used by `isConfigured()`; `CloudinaryConfig.upload_preset` is declared but not passed to the SDK.
3. `filename(req, file)` receives an empty null-prototype `req.body`; use `req.headers` for early metadata or a separate pre-middleware that populates `req.body`.
4. `cloudStorage.metadata` is merged into `result.cloudMetadata` (`file.cloudMetadata`), not transmitted as provider metadata.
5. `publicUrl` for SFTP/FTP is a descriptive string, not a browsable URL; `cdnUrl` is populated only for AWS `cdnDomain` + `useCdn: true`.
6. Cloud uploads always write a Multer temp file to disk first; "cloud only" means `keepLocalCopy: false`, not zero disk usage or direct streaming.
7. There is no package-level retry logic for cloud uploads; only SDK-level retries apply (e.g. AWS SDK retries).
8. `res.status(4xx)` in a controller is how the response-cleanup hook triggers; thrown errors are handled via `next(err)` / `asyncHandler`.
9. `website/` is a Next.js app with its own `package.json` and lockfile; root `npm run build` only builds the library.
10. `Readme.md` uses capital `R` on disk (`D:\Personal\upload-smith\Readme.md`) while `package.json` `files` references `README.md`; Windows is case-insensitive, but Linux packaging may miss the file. Verify before publishing.
11. The playground loads the built root library from `dist/cjs/index.js` at runtime; run `npm run build` at the root before starting the website, or local/URL execution will fail. Cloud providers only validate placeholder configs in the browser-facing API.

## Documentation rules

- Treat `src/` as authoritative over `Readme.md`, `Changelog.md`, and `website/`.
- Keep all code snippets executable against the exported API; include `express` import and `const app = express()` for standalone website examples, and `express.json()` before routes reading `req.body`.
- Do not reintroduce `upload.array()`, `upload.urlUpload()`, `cloudStorage.config`, `publicAccess`, `CLOUD_UPLOAD_ERROR`, or `TOO_MANY_REDIRECTS` 502 into docs.
