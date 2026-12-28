# ARCHITECTURE.md

## Module graph

`src/index.ts` re-exports `uploader.js`, `asyncHandler.js`, `cleanup.js`, `types.js`, `error.js`, `urlUpload.js`, `cloudStorage.js`.

```
createUploader (src/uploader.ts)
  ├─ validateUploaderConfig (src/validators.ts)
  ├─ CloudStorageService (src/cloudStorage.ts) when cloudStorage.enabled
  │    └─ provider factory -> src/external-storage-services/*.service.ts
  ├─ multer.diskStorage({ destination: resolveUploadPath, filename: custom|timestamp })
  ├─ multer({ fileFilter: validateExtension, limits.fileSize })
  ├─ wrap() -> validate, compressImage, cloud upload, attachCleanupHandler
  └─ returns { single, multiple, config, cloudStorage }

downloadFromUrl (src/urlUpload.ts)
  ├─ validateUrl / validateDomain / validateAndSanitizeFilename / validateExtension
  ├─ resolveUploadPath / resolveFileSizeLimit (min with urlUpload.maxSizeMB)
  ├─ http/https request loop (redirects, headers, timeout, streamed size check)
  └─ optional compressImage -> writes local file, returns UrlDownloadResult
```

## Request lifecycle: `single()` / `multiple()`

1. `createUploader(config)` calls `validateUploaderConfig` (`src/validators.ts:11`) at construction time. Fail-fast checks: `fieldName`, `partialUpload`/`maxFiles` require `multiple`, `allowedExtensions` non-empty, `sizeConfig` values > 0, `folderConfig.byCategory` requires `extensionMap`, `imageQuality` 1..100.
2. `new CloudStorageService(cloudStorageConfig)` is created only when `enabled: true`; it validates provider and provider-key presence, then instantiates the provider class (`src/cloudStorage.ts:30`).
3. Multer `diskStorage` writes to `resolveUploadPath(file, folderConfig)` (`src/helpers.ts:21`): base `folderConfig.basePath ?? "uploads"`, then optional `extensionMap[ext] ?? "others"` when `byCategory`, then `/<ext>` when `byExtension`, with `ensureDir` unless `autoCreate === false`.
4. `fileFilter` initializes `req.rejectedFiles` and calls `validateExtension`. When `partialUpload && multiple`, invalid files are recorded in `req.rejectedFiles` and skipped (`cb(null, false)`); otherwise an `InvalidFileExtensionError` is forwarded.
5. `wrap` (`src/uploader.ts:98`) handles Multer errors first: cleanup if `cleanupOnError`, then `mapMulterError` (`src/helpers.ts:62`) translates `LIMIT_FILE_SIZE` -> `FileSizeExceededError`, `LIMIT_FILE_COUNT` / extra files with matching field -> `TooManyFilesError`, other `LIMIT_UNEXPECTED_FILE` -> `InvalidFieldNameError`.
6. If no files and `requireFile` (default `true`), throws `NoFileUploadedError`; if `requireFile: false`, calls `next()`.
7. For each file: `resolveFileSizeLimit` (`src/helpers.ts:44`) returns `defaultMB ?? 5` MB when `sizeConfig.enabled` is false, else `perExtensionMB[ext] ?? defaultMB ?? 5` MB. Oversized files are rejected or (with `partialUpload && multiple`) cleaned and recorded with `reason: "File exceeds size limit of NMB"`.
8. `compressImage(file, imageQuality)` mutates `file.path`, `file.filename`, `file.size`, and `file.mimetype`.
9. If `cloudStorage` exists, `cloudStorage.uploadFile(file)` uploads each file, tracks the result in `uploadedFiles`, deletes the local temp file unless `keepLocalCopy`, optionally attaches `cdnUrl` when `useCdn`, and copies result fields onto the Multer file (`cloudUrl`, `cloudPath`, `publicUrl`, `cdnUrl`, `cloudProvider`, `cloudMetadata`). On failure, all tracked cloud uploads and local files are cleaned and the error is forwarded.
10. `attachCleanupHandler(req, res, cloudStorage)` (`src/uploader.ts:256`) wraps `res.status`/`res.json`/`res.send` and listens to `res.finish`: if a 4xx/5xx response is produced, delete local files and tracked cloud uploads; on success, `cloudStorage.clearTracking()`.

## Cloud provider layer

- `ICloudStorageProvider` (`src/types.ts:396`): `upload(filePath, destinationPath, mimetype)`, `delete(cloudPath)`, `getPublicUrl(cloudPath)`, `getCdnUrl(cloudPath)`, `isConfigured()`.
- `CloudStorageService.uploadFile` (`src/cloudStorage.ts:159`) computes `cloudPath`: `path.join(uploadPath, file.filename)` if `uploadPath` is set; otherwise `destinationPath` if provided; otherwise the local path with its first segment stripped, normalized to `/`.
- `cloudStorage.metadata` is merged into `result.metadata` on the returned object (it is not sent as provider metadata).
- Provider-specific notes:
  - `aws.service.ts`: AWS SDK v3 `S3Client`; maps `AccessDenied` to `CloudStoragePermissionError`; `cdnUrl` from `aws.cdnDomain` + `useCdn`.
  - `azure.service.ts`: `@azure/storage-blob`; auth via `connectionString` OR `accountName`+`accountKey`; `publicAccessLevel`, `blobHTTPHeaders`.
  - `gcs.service.ts`: `@google-cloud/storage`; `keyFilename` or `credentials`; `predefinedAcl`. `apiEndpoint` in types is not used by `isConfigured()`.
  - `cloudinary.service.ts`: `cloudinary.v2.uploader.upload`; uses `cloud_name`, `api_key`, `api_secret`, `folder`, `resource_type`, `tags`; `upload_preset` is declared but not passed.
  - `ftp.service.ts`: `basic-ftp`; connects, ensures remote path, uploads from local file, deletes.
  - `sftp.service.ts`: `ssh2` SFTP; `privateKey` is read with `fs.readFileSync`; ensures remote directories; `STATUS_CODE` must be mapped from `ssh2` internals rather than the CJS default export.
- Rollback: `cleanupAllUploads()` iterates the `uploadedFiles` map, calls `provider.delete(result.cloudPath)`, clears tracking, and throws `CloudStorageUploadError` if any delete failed.

## URL download lifecycle (`downloadFromUrl`)

1. Requires `uploaderConfig.urlUpload?.enabled`, otherwise throws plain `Error("URL upload is not enabled in configuration")`.
2. `validateUrl` allows only `http:`/`https:`.
3. `validateDomain`: `blockedDomains` checked first (exact or subdomain), then `allowedDomains` (exact or subdomain).
4. `validateAndSanitizeFilename` sanitizes path characters, rejects `..` or names starting with `.` via `SuspiciousFileNameError`, caps length at 255; percent escapes are not decoded (`%20` becomes `_20`).
5. Reuses `validateExtension`, `resolveUploadPath`, and `resolveFileSizeLimit`. Effective max size is `Math.min(configMaxSize, (urlUpload.maxSizeMB ?? 50) * 1024 * 1024)`.
6. Streams via `http`/`https`, following redirects up to `maxRedirects` (default 5) when `followRedirects !== false`, re-validating URL/domain on each hop; enforces `timeout` (default 30000 ms), custom `headers`, and `userAgent` (default `"upload-smith"`). Non-2xx -> `HttpError`, loop -> `TooManyRedirectsError`, size exceeded -> `FileSizeExceededError` with partial file removed, socket errors -> `NetworkError` or `UploadTimeoutError`.
7. Optional `compressImage` uses a temporary compressed path, then returns `{ filename, path, size, mimetype, originalUrl, finalUrl }` with `size` and `mimetype` from the final compressed file. No cloud fields are ever added.

## Error model

- `src/error.ts` defines `UPLOAD_ERRORS` (code, type, status, message, optional description) and `UploadError extends Error` with `type`, `code`, `status`, `info`, and `toJSON()`.
- Every specific error class extends `UploadError` and accepts `Partial<UploadErrorInfo>` overrides.
- Express error middleware should use `err.status || 500`, `err.code`, and `err.toJSON ? err.toJSON() : { message: err.message }`.
- `asyncHandler` (`src/asyncHandler.ts`) forwards rejected promises from async route handlers to `next(err)`.

## Build outputs

- `tsconfig.esm.json` -> `dist/esm/` (ESM with `.js` specifiers).
- `tsconfig.cjs.json` -> `dist/cjs/` plus generated `dist/cjs/package.json` containing `{"type":"commonjs"}`.
- `dist/types/index.d.ts` -> declaration output referenced by `package.json` `types` and `exports`.
