# API.md — Runtime contract for upload-smith

Source of truth: `src/`. Types in `src/types.ts`, implementation in `src/uploader.ts`, `src/urlUpload.ts`, `src/cloudStorage.ts`, `src/error.ts`.

## Exports (`src/index.ts`)

- `createUploader(config: UploadConfig)`
- `downloadFromUrl(urlString: string, uploaderConfig: UploadConfig): Promise<UrlDownloadResult>`
- `asyncHandler(fn)`
- `cleanupFile(file?)`, `cleanupFiles(files?)`
- `CloudStorageService`, `createCloudStorageService`, `uploadToCloud`, `deleteFromCloud`
- `UPLOAD_ERRORS`, `UploadError`, and all error classes listed below
- All TypeScript interfaces: `UploadConfig`, `CloudStorageConfig`, `CloudStorageProvider`, `AwsS3Config`, `AzureConfig`, `AzureAuthConfig`, `GcsConfig`, `CloudinaryConfig`, `SftpConfig`, `FtpConfig`, `FolderConfig`, `SizeConfig`, `UrlUploadConfig`, `CloudUploadResult`, `CloudStorageFile`, `ICloudStorageProvider`, `UrlDownloadResult`

## `createUploader(config)`

Returns `{ single, multiple, config, cloudStorage }`:

- `single()`: Express middleware for one file (`upload.single(fieldName)`).
- `multiple()`: Express middleware for up to `maxFiles` files (`upload.array(fieldName, maxFiles)`).
- `config`: the original config object; pass to `downloadFromUrl`.
- `cloudStorage`: `CloudStorageService` instance or `null` when `cloudStorage.enabled` is falsy.
- No `array()` or `urlUpload()` methods exist.

### `UploadConfig`

| Field | Type | Default | Behavior |
| --- | --- | --- | --- |
| `fieldName` | `string` | required | Multipart field name |
| `allowedExtensions` | `string[]` | any | Lowercase extension allowlist without dot |
| `multiple` | `boolean` | `false` | Enable `multiple()` batch uploads |
| `maxFiles` | `number` | `5` | Only valid with `multiple` |
| `requireFile` | `boolean` | `true` | `false` calls `next()` when no file |
| `partialUpload` | `boolean` | `false` | Requires `multiple`; saves valid files, records `req.rejectedFiles` |
| `cleanupOnError` | `boolean` | `true` | Deletes local and tracked cloud files on errors and 4xx/5xx responses |
| `sizeConfig` | `SizeConfig` | see below | Size limits |
| `folderConfig` | `FolderConfig` | `uploads` | Local destination layout |
| `filename` | `(req, file) => string` | `Date.now() + "-" + originalname` | Custom filename; `req.body` is empty null-prototype |
| `compressImage` | `boolean` | `false` | Compress supported images after validation |
| `imageQuality` | `number` | `80` | 1..100 |
| `urlUpload` | `UrlUploadConfig` | disabled | Enables `downloadFromUrl` |
| `cloudStorage` | `CloudStorageConfig` | disabled | Enables cloud uploads |

### `SizeConfig`

- `enabled?: boolean` (default `false`) — turn on per-extension resolution; construction fails if enabled with neither `defaultMB` nor `perExtensionMB`.
- `defaultMB?: number` — default limit in MB (`5` fallback). Fractional MB supported. Global Multer byte limit is `Math.floor(defaultMB * 1024 * 1024) + 1` when `enabled` is falsy or `perExtensionMB` is absent.
- `perExtensionMB?: Record<string, number>` — extension-keyed MB overrides (lowercase, no dot).

### `FolderConfig`

- `basePath?: string` (default `"uploads"`)
- `autoCreate?: boolean` (default `true`)
- `byExtension?: boolean` — appends `/<ext>`
- `byCategory?: boolean` — requires `extensionMap`; appends `extensionMap[ext] ?? "others"` before `byExtension`
- `extensionMap?: Record<string, string>`

### `UrlUploadConfig`

- `enabled: boolean`
- `maxSizeMB?: number` (default `50`)
- `timeout?: number` ms (default `30000`)
- `allowedDomains?: string[]`, `blockedDomains?: string[]` (exact or subdomain match; blocked wins)
- `followRedirects?: boolean` (default `true`), `maxRedirects?: number` (default `5`)
- `headers?: Record<string, string>`, `userAgent?: string` (default `"upload-smith"`)

### `CloudStorageConfig`

| Field | Type | Notes |
| --- | --- | --- |
| `enabled` | `boolean` | Required; creates `CloudStorageService` |
| `provider` | `"aws" \| "azure" \| "gcs" \| "cloudinary" \| "sftp" \| "ftp"` | Required |
| `aws` / `azure` / `gcs` / `cloudinary` / `sftp` / `ftp` | provider config | Required matching key for the chosen provider |
| `uploadPath` | `string` | Cloud path prefix; overrides derived path. Cloudinary uses `cloudinary.folder` instead |
| `keepLocalCopy` | `boolean` | default `false`; local temp file deleted after cloud upload |
| `useCdn` | `boolean` | default `false`; sets `cdnUrl` when provider `cdnDomain` configured |
| `metadata` | `Record<string, string>` | Merged into result `cloudMetadata`; not uploaded as provider metadata |

Provider config essentials (see `src/types.ts` for full fields):

- `aws`: `accessKeyId`, `secretAccessKey`, `region`, `bucket`, optional `acl`, `endpoint`, `forcePathStyle`, `cdnDomain`.
- `azure`: either `connectionString` or `accountName` + `accountKey`; plus `containerName`, optional `endpoint`, `publicAccessLevel`, `blobHTTPHeaders`, `cdnDomain`.
- `gcs`: `projectId`, `bucket`, optional `keyFilename` or `credentials`, `predefinedAcl`, `cdnDomain`. `apiEndpoint` is declared but unused by `isConfigured()`.
- `cloudinary`: `cloud_name`, `api_key`, `api_secret`, optional `secure`, `folder`, `resource_type`, `tags`. `upload_preset` is declared but not used.
- `sftp`: `host`, `username`, `remotePath`, optional `port`, `password`, `privateKey` (path to key file), `passphrase`, `timeout`, `keepalive`, `keepaliveInterval`.
- `ftp`: `host`, `username`, `password`, `remotePath`, optional `port`, `secure`, `secureOptions`, `timeout`, `verbose`, `passive`.

Unsupported/legacy fields: `cloudStorage.config`, `cloudStorage.publicAccess`, `cloudStorage.folder`, `cloudStorage.cdnUrl`, cloud-level `cleanupOnError`, `directUpload`, and `publicUrl` on `cloudStorage` are ignored or unused.

## File objects on `req.file` / `req.files`

Standard Multer `Express.Multer.File` (`fieldname`, `originalname`, `encoding`, `mimetype`, `destination`, `filename`, `path`, `size`, `buffer`, `stream`), plus when a cloud upload succeeds:

- `cloudUrl?: string`, `publicUrl?: string`, `cdnUrl?: string` (AWS CDN only when `cdnDomain` + `useCdn`)
- `cloudProvider?: CloudStorageProvider`, `cloudPath?: string`, `cloudMetadata?: Record<string, any>`
- For SFTP/FTP, `publicUrl`/`cdnUrl` are descriptive location strings, not HTTP URLs.

When `partialUpload && multiple`, `req.rejectedFiles` contains `{ originalname, reason, mimetype?, size? }`.

## `downloadFromUrl(urlString, uploaderConfig)`

- Requires `uploaderConfig.urlUpload.enabled`; otherwise throws `new Error("URL upload is not enabled in configuration")`.
- Saves to local disk using `folderConfig` and `allowedExtensions`; effective size cap is `min(resolveFileSizeLimit(file, sizeConfig), urlUpload.maxSizeMB ?? 50 MB)`.
- Applies `compressImage` / `imageQuality` if enabled.
- Ignores `cloudStorage` entirely.
- Returns `UrlDownloadResult`: `{ filename: string; path: string; size: number; mimetype: string; originalUrl: string; finalUrl: string }`. `size` and `mimetype` reflect the final (possibly compressed) file.

## `CloudStorageService` helpers

- `uploadFile(file, destinationPath?)`, `uploadFiles(files)`, `deleteFile(cloudPath)`
- `cleanupAllUploads()`, `cleanupUpload(filename)`, `clearTracking()`, `getTrackedUploadsCount()`
- `getPublicUrl(cloudPath)`, `getCdnUrl(cloudPath)`, `isConfigured()`, `getProvider()`
- Standalone helpers: `createCloudStorageService(config)`, `uploadToCloud(file, config)`, `deleteFromCloud(cloudPath, config)`

## Error codes and statuses (`UPLOAD_ERRORS`)

| Error class | Code | Status |
| --- | --- | --- |
| `InvalidFileExtensionError` | `INVALID_FILE_EXTENSION` | 400 |
| `FileSizeExceededError` | `FILE_SIZE_EXCEEDED` | 413 |
| `TooManyFilesError` | `TOO_MANY_FILES` | 400 |
| `NoFileUploadedError` | `NO_FILE_UPLOADED` | 400 |
| `InvalidFieldNameError` | `INVALID_FIELD_NAME` | 400 |
| `CompressionFailedError` | `COMPRESSION_FAILED` | 500 |
| `FolderCreationFailedError` | `FOLDER_CREATION_FAILED` | 500 |
| `FileWriteFailedError` | `FILE_WRITE_FAILED` | 500 |
| `FileDeleteFailedError` | `FILE_DELETE_FAILED` | 500 |
| `InvalidConfigurationError` | `INVALID_CONFIGURATION` | 500 |
| `MissingFieldNameError` | `MISSING_FIELD_NAME` | 500 |
| `InvalidUrlError` | `INVALID_URL` | 400 |
| `DomainNotAllowedError` | `DOMAIN_NOT_ALLOWED` | 403 |
| `DomainBlockedError` | `DOMAIN_BLOCKED` | 403 |
| `SuspiciousFileNameError` | `SUSPICIOUS_FILE_NAME` | 400 |
| `UploadTimeoutError` | `UPLOAD_TIMEOUT` | 408 |
| `NetworkError` | `NETWORK_ERROR` | 500 |
| `TooManyRedirectsError` | `TOO_MANY_REDIRECTS` | 400 |
| `HttpError` | `HTTP_ERROR` | 400 |
| `CloudStorageConfigError` | `CLOUD_STORAGE_CONFIG_ERROR` | 500 |
| `CloudStorageConnectionError` | `CLOUD_STORAGE_CONNECTION_ERROR` | 500 |
| `CloudStorageUploadError` | `CLOUD_STORAGE_UPLOAD_ERROR` | 500 |
| `CloudStoragePermissionError` | `CLOUD_STORAGE_PERMISSION_ERROR` | 403 |
| `CloudStorageNotFoundError` | `CLOUD_STORAGE_NOT_FOUND` | 404 |
| `CloudSdkNotInstalledError` | `CLOUD_SDK_NOT_INSTALLED` | 500 |

`UploadError` exposes `type`, `code`, `status`, `info`, `message`, and `toJSON()`.
