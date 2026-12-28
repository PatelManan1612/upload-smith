# Upload Smith

**Upload Smith is an Express.js file upload middleware built on top of Multer that supports AWS S3, Azure Blob Storage, Google Cloud Storage (GCS), Cloudinary, FTP, and SFTP.**

It allows developers to easily handle file uploads in Node.js applications with validation, per-extension size limits, automatic cleanup, image compression, and optional cloud storage.

[![npm version](https://img.shields.io/npm/v/upload-smith.svg)](https://www.npmjs.com/package/upload-smith)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-Support-yellow?logo=buymeacoffee)](https://buymeacoffee.com/manan_patel)

## 🤔 Why Use Upload Smith Instead of Raw Multer?

While Multer is powerful, it requires manual configuration for:

- **Cloud uploads** (S3, Azure, GCS, Cloudinary, FTP, SFTP)
- **File validation** (Extension-based allowlists)
- **Size limits** (Per-extension configuration)
- **Cleanup on error** (Automatic deletion of partial uploads)
- **Image compression** (Built-in Sharp integration)
- **URL imports** (Download and process files from URLs)

Upload Smith provides a single config-driven interface that handles all of the above with minimal setup.

## ✨ Features

- 🎯 **Simple Configuration** - One config object for all upload settings
- ☁️ **Cloud Storage** - Upload to AWS S3, Azure Blob, GCS, Cloudinary, **FTP**, or **SFTP**
- 💾 **Flexible Storage** - Local only, cloud upload with local temp cleanup, or both with `keepLocalCopy`
- 📥 **URL Download Support** - Download and process files from URLs to local disk
- 🔒 **Domain Control** - Whitelist/blacklist domains for URL downloads
- 📁 **Smart Folder Organization** - Organize by extension or custom categories
- 🔐 **Extension Validation** - Whitelist allowed file types
- 📏 **Per-Extension Size Limits** - Different size limits for different file types
- 🖼️ **Automatic Image Compression** - Re-encode supported images in their original format with quality control
- 🧹 **Automatic Cleanup** - Delete files on errors (local and cloud)
- 🔄 **Partial Uploads** - Save valid files even when some fail validation
- 📝 **Custom Filenames** - Full control over file naming
- 💪 **TypeScript Support** - Full type definitions included
- 📦 **Dual Package** - Works with both ESM and CommonJS

## 📦 Installation

```bash
npm install upload-smith
```

## 🚀 Quick Start

### Local Storage (Default)

```javascript
import express from "express";
import { createUploader } from "upload-smith";

const app = express();

const uploader = createUploader({
  fieldName: "file",
  allowedExtensions: ["jpg", "png", "pdf"],
  sizeConfig: {
    defaultMB: 5,
  },
  folderConfig: {
    basePath: "uploads",
  },
});

app.post("/upload", uploader.single(), (req, res) => {
  res.json({
    path: req.file.path,
    filename: req.file.filename,
  });
});

app.listen(3000);
```

### Cloud Storage Only

```javascript
const uploader = createUploader({
  fieldName: "file",
  allowedExtensions: ["jpg", "png", "pdf"],
  sizeConfig: {
    defaultMB: 10,
  },
  cloudStorage: {
    enabled: true,
    provider: "aws",
    aws: {
      region: process.env.AWS_REGION,
      bucket: process.env.AWS_BUCKET,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
    uploadPath: "uploads",
    keepLocalCopy: false, // Default - local temp file is deleted after upload
  },
});

app.post("/upload", uploader.single(), (req, res) => {
  res.json({
    cloudUrl: req.file.cloudUrl,
    publicUrl: req.file.publicUrl,
  });
});
```

### Cloud Storage + Local Copy

```javascript
const uploader = createUploader({
  fieldName: "file",
  allowedExtensions: ["jpg", "png", "pdf"],
  folderConfig: {
    basePath: "uploads", // For local copy
  },
  cloudStorage: {
    enabled: true,
    provider: "aws",
    aws: {
      region: process.env.AWS_REGION,
      bucket: process.env.AWS_BUCKET,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
    uploadPath: "uploads",
    keepLocalCopy: true, // Keep local copy as well
  },
});

app.post("/upload", uploader.single(), (req, res) => {
  res.json({
    // Local file info
    localPath: req.file.path,
    filename: req.file.filename,
    // Cloud file info
    cloudUrl: req.file.cloudUrl,
    publicUrl: req.file.publicUrl,
  });
});
```

## 📖 Documentation

### Table of Contents

- [Storage Modes](#storage-modes)
- [Cloud Storage Configuration](#cloud-storage-configuration)
- [AWS S3 Setup](#aws-s3-setup)
- [Azure Blob Storage Setup](#azure-blob-storage-setup)
- [Google Cloud Storage Setup](#google-cloud-storage-setup)
- [Cloudinary Setup](#cloudinary-setup)
- [SFTP Setup](#sftp-setup)
- [FTP Setup](#ftp-setup)
- [URL Upload Feature](#url-upload-feature)
- [Per-Extension Size Limits](#per-extension-size-limits)
- [Image Compression](#image-compression)
- [Folder Organization](#folder-organization)
- [Custom Filenames](#custom-filenames)
- [Multiple Files](#multiple-files)
- [Partial Uploads](#partial-uploads)
- [Complete Configuration Options](#-complete-configuration-options)
- [Error Types Reference](#-error-types-reference)
- [Real-World Examples](#-real-world-examples)

---

## Storage Modes

Upload Smith supports three storage modes:

### 1. Local Only (Default)

Files saved to local disk only. No cloud configuration needed.

```javascript
const uploader = createUploader({
  fieldName: "file",
  folderConfig: {
    basePath: "uploads",
  },
  // No cloudStorage config
});
```

**Use case:** Development, simple applications, no cloud infrastructure needed.

### 2. Cloud Only

Files are temporarily saved to disk, uploaded to cloud storage, and then deleted locally.

```javascript
const uploader = createUploader({
  fieldName: "file",
  cloudStorage: {
    enabled: true,
    provider: "aws",
    aws: {
      /* ... AWS S3 config ... */
    },
    keepLocalCopy: false, // Default - no local copy
  },
});
```

**Use case:** Production apps, scalable storage, CDN delivery, serverless deployments.

### 3. Cloud + Local Copy

Files uploaded to cloud AND saved locally.

```javascript
const uploader = createUploader({
  fieldName: "file",
  folderConfig: {
    basePath: "uploads", // For local copy
  },
  cloudStorage: {
    enabled: true,
    provider: "aws",
    aws: {
      /* ... AWS S3 config ... */
    },
    keepLocalCopy: true, // Keep local copy
  },
});
```

**Use case:** Backup strategy, migration period, hybrid deployments.

---

## Cloud Storage Configuration

### Common Configuration

```javascript
cloudStorage: {
  enabled: true,                     // Enable cloud storage
  provider: 'aws' | 'azure' | 'gcs' | 'cloudinary' | 'sftp' | 'ftp',
  aws: { /* AWS config (required when provider is 'aws') */ },
  azure: { /* Azure config */ },
  gcs: { /* GCS config */ },
  cloudinary: { /* Cloudinary config */ },
  sftp: { /* SFTP config */ },
  ftp: { /* FTP config */ },
  uploadPath?: string,               // Cloud folder/prefix path (overrides folderConfig)
  useCdn?: boolean,                  // Include cdnUrl when provider supports a CDN domain
  metadata?: Record<string, string>, // Merged into result.cloudMetadata (not sent to providers)
  keepLocalCopy?: boolean            // Keep local copy after cloud upload (default: false)
}
```

> **Note:** Provider settings go under the provider name (`aws`, `azure`, `gcs`, `cloudinary`, `sftp`, `ftp`), not under `cloudStorage.config`. The legacy options `publicAccess`, `folder`, `cdnUrl`, `cleanupOnError`, and `publicUrl` on `cloudStorage` are not used; use `uploadPath`, the provider's own settings, and the top-level `cleanupOnError`. `directUpload` and `publicUrl` exist in the TypeScript interface but are not implemented.

### `keepLocalCopy` Behavior

| `keepLocalCopy`   | Local Disk | Cloud Storage | Use Case                  |
| ----------------- | ---------- | ------------- | ------------------------- |
| `false` (default) | ❌ Temp file deleted after upload | ✅ Yes | Production, scalable apps |
| `true`            | ✅ Yes     | ✅ Yes        | Backup, migration, hybrid |
| Not configured    | ✅ Yes     | ❌ No         | Development, simple apps  |

> Cloud uploads still use Multer's disk storage for a temporary file before sending it to the provider.

---

## AWS S3 Setup

### Configuration

```javascript
const uploader = createUploader({
  fieldName: "file",
  allowedExtensions: ["jpg", "png", "pdf"],
  cloudStorage: {
    enabled: true,
    provider: "aws",
    aws: {
      region: "us-east-1",
      bucket: "my-bucket",
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
    uploadPath: "uploads/images",
    keepLocalCopy: false, // Cloud only
  },
});
```

### Environment Variables

```bash
AWS_REGION=us-east-1
AWS_BUCKET=my-bucket
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
```

---

## Azure Blob Storage Setup

### Configuration

```javascript
const uploader = createUploader({
  fieldName: "file",
  cloudStorage: {
    enabled: true,
    provider: "azure",
    azure: {
      accountName: "mystorageaccount",
      accountKey: process.env.AZURE_ACCOUNT_KEY,
      containerName: "uploads",
      // Optional: use connection string instead
      // connectionString: process.env.AZURE_STORAGE_CONNECTION_STRING,
    },
    uploadPath: "documents",
    keepLocalCopy: false,
  },
});
```

### Environment Variables

```bash
AZURE_ACCOUNT_NAME=mystorageaccount
AZURE_ACCOUNT_KEY=your-account-key-here
# Or use connection string
AZURE_STORAGE_CONNECTION_STRING=DefaultEndpointsProtocol=https;AccountName=...
```

---

## Google Cloud Storage Setup

### Configuration

```javascript
const uploader = createUploader({
  fieldName: "file",
  cloudStorage: {
    enabled: true,
    provider: "gcs",
    gcs: {
      projectId: "my-project-id",
      bucket: "my-bucket",
      keyFilename: "./gcs-credentials.json",
      // Or use credentials object
      // credentials: {
      //   client_email: process.env.GCS_CLIENT_EMAIL,
      //   private_key: process.env.GCS_PRIVATE_KEY,
      // },
    },
    uploadPath: "uploads",
    keepLocalCopy: false,
  },
});
```

### Environment Variables

```bash
GCP_PROJECT_ID=my-project-id
GCS_BUCKET_NAME=my-bucket
GCS_KEY_FILENAME=./gcs-credentials.json
```

### Service Account Permissions

The service account needs these roles:

- `Storage Object Creator`
- `Storage Object Viewer`
- `Storage Object Admin` (for deletion)

---

## Cloudinary Setup

### Configuration

```javascript
const uploader = createUploader({
  fieldName: "file",
  cloudStorage: {
    enabled: true,
    provider: "cloudinary",
    cloudinary: {
      cloud_name: "my-cloud",
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    },
    uploadPath: "product-images",
    keepLocalCopy: false,
  },
});
```

### Environment Variables

```bash
CLOUDINARY_CLOUD_NAME=my-cloud
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=abcdefghijklmnopqrstuvwxyz123456
```

---

## SFTP Setup

### Configuration

```javascript
const uploader = createUploader({
  fieldName: "file",
  cloudStorage: {
    enabled: true,
    provider: "sftp",
    sftp: {
      host: "sftp.example.com",
      port: 22,
      username: "myuser",
      password: "mypassword",
      // Or use private key
      // privateKey: fs.readFileSync('./id_rsa', 'utf8'),
      // passphrase: 'key-passphrase',
      remotePath: "/uploads/data",
    },
    keepLocalCopy: false,
  },
});
```

### Authentication Options

- **Password**: Simple username/password authentication.
- **Private Key**: Provide `privateKey` as the path to your `.pem` or `id_rsa` file (read with `fs.readFileSync`).
- **Passphrase**: Optional passphrase if your private key is encrypted.

---

## FTP Setup

### Configuration

```javascript
const uploader = createUploader({
  fieldName: "file",
  cloudStorage: {
    enabled: true,
    provider: "ftp",
    ftp: {
      host: "ftp.example.com",
      port: 21,
      username: "ftpuser",
      password: "ftppassword",
      remotePath: "/public_html/uploads",
      secure: true, // Use FTPS (FTP over TLS)
      passive: true,
    },
    keepLocalCopy: false,
  },
});
```

### Security Options

- **secure**: Set to `true` to enable FTPS (explicit TLS).
- **secureOptions**: Native Node.js TLS options (e.g., `{ rejectUnauthorized: false }` for self-signed certs).

---

## URL Upload Feature

Download files from URLs to local disk. `downloadFromUrl` validates the URL/domain/extension, enforces `sizeConfig` and `urlUpload.maxSizeMB`, and applies `compressImage`/`imageQuality`.

> **Note:** URL downloads ignore `cloudStorage` (`keepLocalCopy`, `uploadPath`, providers) and never return `cloudUrl`, `publicUrl`, or `cloudPath`. Filenames extracted from URL paths are sanitized literally (percent escapes such as `%20` become `_20`).

```javascript
import express from "express";
import { createUploader, downloadFromUrl } from "upload-smith";

app.use(express.json());

const uploader = createUploader({
  fieldName: "file",
  allowedExtensions: ["jpg", "png", "webp"],
  compressImage: true,
  imageQuality: 80,
  folderConfig: {
    basePath: "uploads",
  },
  urlUpload: {
    enabled: true,
    maxSizeMB: 20,
    allowedDomains: ["imgur.com", "picsum.photos"],
  },
});

app.post("/import-from-url", async (req, res, next) => {
  try {
    const result = await downloadFromUrl(req.body.url, uploader.config);
    res.json({
      success: true,
      filename: result.filename,
      path: result.path,
      size: result.size,
      mimetype: result.mimetype,
      originalUrl: result.originalUrl,
      finalUrl: result.finalUrl,
    });
  } catch (error) {
    next(error);
  }
});
```

### Domain Whitelist (Allow Only Trusted Domains)

```javascript
urlUpload: {
  enabled: true,
  allowedDomains: [
    "imgur.com",        // Allows imgur.com and i.imgur.com
    "picsum.photos",    // Allows picsum.photos
    "unsplash.com",     // Allows unsplash.com and images.unsplash.com
  ],
}

// ✅ Allowed: https://i.imgur.com/abc123.jpg
// ✅ Allowed: https://picsum.photos/200/300
// ❌ Blocked: https://malicious-site.com/image.jpg (not in whitelist)
```

### Domain Blacklist (Block Specific Domains)

```javascript
urlUpload: {
  enabled: true,
  blockedDomains: [
    "malicious.com",
    "spam-site.net",
    "untrusted.org",
  ],
  // No allowedDomains = allow all EXCEPT blocked ones
}

// ✅ Allowed: https://imgur.com/abc123.jpg
// ✅ Allowed: https://any-other-site.com/image.png
// ❌ Blocked: https://malicious.com/image.jpg
```

### Combined Whitelist + Blacklist

```javascript
urlUpload: {
  enabled: true,
  allowedDomains: [
    "imgur.com",
    "picsum.photos",
    "cdn.example.com",
  ],
  blockedDomains: [
    "spam.cdn.example.com", // Block specific subdomain
  ],
}

// Blacklist checked FIRST, then whitelist
// ✅ Allowed: https://imgur.com/image.jpg (whitelisted, not blacklisted)
// ✅ Allowed: https://cdn.example.com/file.png (whitelisted, not blacklisted)
// ❌ Blocked: https://spam.cdn.example.com/bad.jpg (blacklisted)
// ❌ Blocked: https://unsplash.com/photo.jpg (not whitelisted)
```

### Advanced URL Upload Configuration

```javascript
urlUpload: {
  enabled: true,
  maxSizeMB: 50,              // Max download size
  timeout: 60000,             // 60 second timeout
  maxRedirects: 5,            // Follow up to 5 redirects
  followRedirects: true,      // Enable redirect following
  userAgent: "Mozilla/5.0",   // Custom User-Agent
  headers: {
    "Accept": "image/*",      // Custom headers
    "X-Custom": "value",
  },
  allowedDomains: ["trusted-cdn.com"],
  blockedDomains: ["banned-site.com"],
}
```

---

## Per-Extension Size Limits

```javascript
const uploader = createUploader({
  fieldName: "documents",
  allowedExtensions: ["jpg", "png", "pdf", "docx"],
  sizeConfig: {
    enabled: true,
    defaultMB: 5, // Fallback for unlisted extensions
    perExtensionMB: {
      jpg: 10, // 10MB for images
      png: 10,
      pdf: 20, // 20MB for PDFs
      docx: 15, // 15MB for Word docs
    },
  },
});
```

Fractional MB values are supported. Limits are enforced in whole bytes.

---

## Image Compression

Compress images before uploading (works for both local and cloud storage):

```javascript
const uploader = createUploader({
  fieldName: "photos",
  allowedExtensions: ["jpg", "png", "webp"],
  compressImage: true, // Enable compression
  imageQuality: 80, // 80% quality (1-100)
  sizeConfig: {
    defaultMB: 10,
  },
  cloudStorage: {
    enabled: true,
    provider: "cloudinary",
    cloudinary: {
      /* ... */
    },
  },
});
```

**Note:** Compression works for regular uploads and URL downloads. It preserves the image format for `jpg`, `jpeg`, `png`, `webp`, `gif`, and `tiff` files. The resulting filename ends in `-compressed.<original-ext>`, and the reported file size reflects the output.

---

## Folder Organization

**Local Storage - By Extension:**

```javascript
const uploader = createUploader({
  fieldName: "file",
  folderConfig: {
    basePath: "uploads",
    byExtension: true, // Creates: uploads/jpg, uploads/pdf, etc.
  },
});
```

**Local Storage - By Category:**

```javascript
const uploader = createUploader({
  fieldName: "file",
  allowedExtensions: ["jpg", "png", "pdf", "docx"],
  folderConfig: {
    basePath: "uploads",
    byCategory: true,
    extensionMap: {
      jpg: "images",
      png: "images",
      pdf: "documents",
      docx: "documents",
    },
    // Creates: uploads/images, uploads/documents
  },
});
```

**Local Storage - Combined (Category + Extension):**

```javascript
const uploader = createUploader({
  fieldName: "file",
  folderConfig: {
    basePath: "uploads",
    byCategory: true,
    byExtension: true, // Creates: uploads/images/jpg, uploads/documents/pdf
    extensionMap: {
      jpg: "images",
      png: "images",
      pdf: "documents",
    },
  },
});
```

**Note:** `folderConfig` is used for local storage or when `keepLocalCopy: true`, and `byCategory` requires `extensionMap`. For the cloud path prefix, use `cloudStorage.uploadPath`.

---

## Custom Filenames

```javascript
const uploader = createUploader({
  fieldName: "avatar",
  filename: (req, file) => {
    const userId = req.user.id; // From auth middleware
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    return `user-${userId}-${timestamp}${ext}`;
  },
});
```

**Note:** During the `filename` callback, `req.body` is an empty null-prototype object (not form fields). Use `req.headers`, `req.query`, or authentication middleware instead.

---

## Multiple Files

```javascript
const uploader = createUploader({
  fieldName: "files",
  multiple: true,
  maxFiles: 10,
  allowedExtensions: ["jpg", "png", "pdf"],
  sizeConfig: {
    defaultMB: 10,
  },
  cloudStorage: {
    enabled: true,
    provider: "aws",
    aws: {
      region: process.env.AWS_REGION,
      bucket: process.env.AWS_BUCKET,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
    uploadPath: "uploads",
    keepLocalCopy: false,
  },
});

app.post("/upload-multiple", uploader.multiple(), (req, res) => {
  res.json({
    files: req.files.map((f) => ({
      cloudUrl: f.cloudUrl,
      publicUrl: f.publicUrl,
    })),
  });
});
```

---

## Partial Uploads

Save valid files even when some fail validation:

```javascript
const uploader = createUploader({
  fieldName: "files",
  allowedExtensions: ["jpg", "png", "pdf"],
  multiple: true,
  partialUpload: true, // Enable partial uploads
  sizeConfig: {
    enabled: true,
    defaultMB: 5,
    perExtensionMB: {
      jpg: 5,
      png: 5,
      pdf: 10,
    },
  },
});

app.post("/upload", uploader.multiple(), (req, res) => {
  const uploaded = req.files;
  const rejected = req.rejectedFiles || [];

  res.json({
    uploaded: uploaded.map((f) => ({
      name: f.originalname,
      cloudUrl: f.cloudUrl,
    })),
    rejected: rejected.map((r) => ({
      name: r.originalname,
      reason: r.reason,
    })),
  });
});
```

**Without `partialUpload`:** Upload 5 files, 1 invalid → ❌ ALL 5 rejected  
**With `partialUpload`:** Upload 5 files, 1 invalid → ✅ 4 saved, 1 rejected with reason

---

## 🎯 Complete Configuration Options

```typescript
createUploader({
  fieldName: string,
  allowedExtensions?: string[],
  multiple?: boolean,
  maxFiles?: number,
  requireFile?: boolean,
  cleanupOnError?: boolean,
  partialUpload?: boolean,
  compressImage?: boolean,
  imageQuality?: number,
  filename?: (req, file) => string,
  sizeConfig?: {
    enabled?: boolean,
    defaultMB?: number,
    perExtensionMB?: Record<string, number>
  },
  folderConfig?: {
    basePath?: string,
    autoCreate?: boolean,
    byExtension?: boolean,
    byCategory?: boolean,
    extensionMap?: Record<string, string>
  },
  urlUpload?: {
    enabled: boolean,
    maxSizeMB?: number,
    timeout?: number,
    allowedDomains?: string[],
    blockedDomains?: string[],
    maxRedirects?: number,
    followRedirects?: boolean,
    userAgent?: string,
    headers?: Record<string, string>
  },
  cloudStorage?: {
    enabled: boolean,
    provider: 'aws' | 'azure' | 'gcs' | 'cloudinary' | 'sftp' | 'ftp',
    aws?: {
      region: string,
      bucket: string,
      accessKeyId: string,
      secretAccessKey: string,
      cdnDomain?: string
    },
    azure?: {
      connectionString?: string,
      accountName?: string,
      accountKey?: string,
      containerName: string,
      publicAccessLevel?: 'blob' | 'container' | 'none'
    },
    gcs?: {
      projectId: string,
      bucket: string,
      keyFilename?: string,
      credentials?: object,
      predefinedAcl?: string,
      apiEndpoint?: string
    },
    cloudinary?: {
      cloud_name: string,
      api_key: string,
      api_secret: string,
      folder?: string,
      tags?: string[],
      upload_preset?: string
    },
    sftp?: {
      host: string,
      port?: number,
      username: string,
      password?: string,
      privateKey?: string,
      passphrase?: string,
      remotePath: string,
      timeout?: number
    },
    ftp?: {
      host: string,
      port?: number,
      username: string,
      password: string,
      remotePath: string,
      secure?: boolean,
      secureOptions?: object,
      passive?: boolean
    },
    uploadPath?: string,
    useCdn?: boolean,
    metadata?: Record<string, string>,
    keepLocalCopy?: boolean
  }
});
```

---

## 📊 File Object Structure

### With Cloud Storage Only (`keepLocalCopy: false`)

```javascript
{
  fieldname: 'file',
  originalname: 'photo.jpg',
  mimetype: 'image/jpeg',
  size: 524288,

  // Cloud storage info
  cloudUrl: 'https://s3.amazonaws.com/bucket/uploads/photo.jpg',
  cloudPath: 'uploads/photo.jpg',
  publicUrl: 'https://my-bucket.s3.amazonaws.com/uploads/photo.jpg',
  cdnUrl: 'https://cdn.example.com/uploads/photo.jpg',
  cloudProvider: 'aws',
  cloudMetadata: {
    eTag: '"abc123"',
    versionId: 'xyz789'
  }
}
```

### With Cloud Storage + Local Copy (`keepLocalCopy: true`)

```javascript
{
  fieldname: 'file',
  originalname: 'photo.jpg',
  encoding: '7bit',
  mimetype: 'image/jpeg',
  destination: 'uploads/images',    // Local path
  filename: '1234567890-photo.jpg',
  path: 'uploads/images/1234567890-photo.jpg', // Local path
  size: 524288,

  // Cloud storage info
  cloudUrl: 'https://s3.amazonaws.com/bucket/uploads/photo.jpg',
  cloudPath: 'uploads/photo.jpg',
  publicUrl: 'https://my-bucket.s3.amazonaws.com/uploads/photo.jpg',
  cdnUrl: 'https://cdn.example.com/uploads/photo.jpg',
  cloudProvider: 'aws',
  cloudMetadata: {
    eTag: '"abc123"',
    versionId: 'xyz789'
  }
}
```

### Local Storage Only (No Cloud)

```javascript
{
  fieldname: 'file',
  originalname: 'photo.jpg',
  encoding: '7bit',
  mimetype: 'image/jpeg',
  destination: 'uploads/images',
  filename: '1234567890-photo.jpg',
  path: 'uploads/images/1234567890-photo.jpg',
  size: 1048576
}
```

> Cloud fields are added only on successful cloud uploads. `cdnUrl` is populated only for AWS when `aws.cdnDomain` and `useCdn: true` are set. For SFTP/FTP, `publicUrl` and `cdnUrl` are descriptive location strings, not HTTP URLs. `cloudMetadata` combines provider response fields with your `cloudStorage.metadata` object; custom metadata is not sent to the provider.

---

## 🚨 Error Types Reference

These are the codes and HTTP statuses defined in `UPLOAD_ERRORS` (`src/error.ts`).

### Cloud Storage Errors

| Error                             | Code                            | Status | When it occurs                    |
| --------------------------------- | ------------------------------- | ------ | --------------------------------- |
| `CloudStorageConfigError`         | `CLOUD_STORAGE_CONFIG_ERROR`    | 500    | Invalid cloud configuration       |
| `CloudStorageConnectionError`     | `CLOUD_STORAGE_CONNECTION_ERROR`| 500    | Failed to connect to provider     |
| `CloudStorageUploadError`         | `CLOUD_STORAGE_UPLOAD_ERROR`    | 500    | Cloud upload or delete failed     |
| `CloudStoragePermissionError`     | `CLOUD_STORAGE_PERMISSION_ERROR`| 403    | Permission denied by provider     |
| `CloudStorageNotFoundError`       | `CLOUD_STORAGE_NOT_FOUND`       | 404    | Cloud resource not found          |
| `CloudSdkNotInstalledError`       | `CLOUD_SDK_NOT_INSTALLED`       | 500    | Required provider SDK is missing  |

### URL Upload Errors

| Error                   | Code                 | Status | When it occurs                    |
| ----------------------- | -------------------- | ------ | --------------------------------- |
| `InvalidUrlError`       | `INVALID_URL`        | 400    | Malformed URL or bad protocol     |
| `DomainBlockedError`    | `DOMAIN_BLOCKED`     | 403    | Domain is in blocklist            |
| `DomainNotAllowedError` | `DOMAIN_NOT_ALLOWED` | 403    | Domain not in whitelist           |
| `SuspiciousFileNameError` | `SUSPICIOUS_FILE_NAME` | 400  | Path traversal or suspicious name |
| `TooManyRedirectsError` | `TOO_MANY_REDIRECTS` | 400    | Exceeded max redirects            |
| `UploadTimeoutError`    | `UPLOAD_TIMEOUT`     | 408    | Download timed out                |
| `HttpError`             | `HTTP_ERROR`         | 400    | Non-200 HTTP response             |
| `NetworkError`          | `NETWORK_ERROR`      | 500    | Network/connection failure        |

### Regular Upload Errors

| Error                       | Code                     | Status | When it occurs                |
| --------------------------- | ------------------------ | ------ | ----------------------------- |
| `InvalidFileExtensionError` | `INVALID_FILE_EXTENSION` | 400    | File type not allowed         |
| `FileSizeExceededError`     | `FILE_SIZE_EXCEEDED`     | 413    | File exceeds size limit       |
| `TooManyFilesError`         | `TOO_MANY_FILES`         | 400    | More than `maxFiles` uploaded |
| `NoFileUploadedError`       | `NO_FILE_UPLOADED`       | 400    | No file sent in request       |
| `InvalidFieldNameError`     | `INVALID_FIELD_NAME`     | 400    | Unexpected multipart field    |
| `CompressionFailedError`    | `COMPRESSION_FAILED`     | 500    | Sharp compression failed      |
| `FolderCreationFailedError` | `FOLDER_CREATION_FAILED` | 500    | Could not create local folder |
| `FileWriteFailedError`      | `FILE_WRITE_FAILED`      | 500    | Could not write local file    |
| `FileDeleteFailedError`     | `FILE_DELETE_FAILED`     | 500    | Could not delete local file   |
| `InvalidConfigurationError` | `INVALID_CONFIGURATION`  | 500    | Invalid uploader setup        |
| `MissingFieldNameError`     | `MISSING_FIELD_NAME`     | 500    | `fieldName` not configured    |

All errors include:

- `message` - Human-readable error message
- `code` - Machine-readable error code
- `status` - HTTP status code
- `info` - Additional context (optional)

---

## 💡 Real-World Examples

### Profile Picture Upload (Cloud Only)

```javascript
const profileUploader = createUploader({
  fieldName: "profilePic",
  allowedExtensions: ["jpg", "jpeg", "png"],
  sizeConfig: { defaultMB: 5 },
  compressImage: true,
  imageQuality: 85,
  cloudStorage: {
    enabled: true,
    provider: "cloudinary",
    cloudinary: {
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      folder: "profile-pictures",
    },
    keepLocalCopy: false,
  },
});

app.post("/profile/upload", profileUploader.single(), (req, res) => {
  res.json({
    profilePicUrl: req.file.publicUrl,
  });
});
```

### Document Management System (Cloud + Local Backup)

```javascript
const documentUploader = createUploader({
  fieldName: "documents",
  allowedExtensions: ["pdf", "docx", "xlsx"],
  multiple: true,
  maxFiles: 20,
  partialUpload: true,
  sizeConfig: {
    enabled: true,
    defaultMB: 20,
    perExtensionMB: {
      pdf: 25,
      docx: 20,
      xlsx: 15,
    },
  },
  folderConfig: {
    basePath: "uploads/documents",
    byExtension: true,
  },
  cloudStorage: {
    enabled: true,
    provider: "aws",
    aws: {
      region: process.env.AWS_REGION,
      bucket: process.env.AWS_BUCKET,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
    uploadPath: "documents",
    keepLocalCopy: true,
    metadata: {
      department: "legal",
    },
  },
});

app.post("/documents/upload", documentUploader.multiple(), (req, res) => {
  res.json({
    uploaded: req.files.map((f) => ({
      name: f.originalname,
      cloudUrl: f.cloudUrl,
      localPath: f.path, // Available because keepLocalCopy: true
    })),
    rejected: req.rejectedFiles || [],
  });
});
```

### Media Gallery (Cloud with URL Import)

```javascript
const galleryUploader = createUploader({
  fieldName: "media",
  allowedExtensions: ["jpg", "png", "gif", "mp4"],
  multiple: true,
  maxFiles: 50,
  sizeConfig: {
    enabled: true,
    perExtensionMB: {
      jpg: 15,
      png: 15,
      gif: 10,
      mp4: 100,
    },
  },
  compressImage: true,
  imageQuality: 80,
  cloudStorage: {
    enabled: true,
    provider: "gcs",
    gcs: {
      projectId: process.env.GCP_PROJECT_ID,
      bucket: process.env.GCS_BUCKET_NAME,
      keyFilename: "./gcs-credentials.json",
    },
    uploadPath: "gallery",
    keepLocalCopy: false,
  },
  urlUpload: {
    enabled: true,
    maxSizeMB: 100,
    allowedDomains: ["imgur.com", "giphy.com"],
  },
});

app.use(express.json());

app.post("/gallery/upload", galleryUploader.multiple(), (req, res) => {
  res.json({
    uploaded: req.files.map((f) => ({
      url: f.publicUrl,
      type: f.mimetype,
    })),
  });
});

app.post("/gallery/import", async (req, res, next) => {
  try {
    const result = await downloadFromUrl(req.body.url, galleryUploader.config);
    res.json({
      success: true,
      path: result.path,
      filename: result.filename,
      size: result.size,
    });
  } catch (error) {
    next(error);
  }
});
```

### Simple Local Storage (No Cloud)

```javascript
const simpleUploader = createUploader({
  fieldName: "file",
  allowedExtensions: ["jpg", "png", "pdf"],
  sizeConfig: {
    defaultMB: 10,
  },
  folderConfig: {
    basePath: "uploads",
    byExtension: true,
  },
  // No cloudStorage config - works exactly as before
});

app.post("/upload", simpleUploader.single(), (req, res) => {
  res.json({
    path: req.file.path,
    filename: req.file.filename,
  });
});
```

---

## 🔧 TypeScript Support

Full TypeScript definitions are included. For `req.rejectedFiles`, add this to your project:

```typescript
// express-extensions.d.ts
declare global {
  namespace Express {
    interface Request {
      rejectedFiles?: Array<{
        originalname: string;
        reason: string;
        mimetype?: string;
        size?: number;
      }>;
    }
  }
}

export {};
```

---

## 🧪 Testing

### Regular File Uploads

```bash
# Single file
curl -F "file=@photo.jpg" http://localhost:3000/upload

# Multiple files
curl -F "files=@photo1.jpg" \
     -F "files=@photo2.jpg" \
     -F "files=@document.pdf" \
     http://localhost:3000/upload

# With headers (for custom filename)
curl -H "x-user-id: 12345" \
     -F "file=@photo.jpg" \
     http://localhost:3000/upload
```

### URL Uploads

```bash
# Download from URL
curl -X POST http://localhost:3000/import \
  -H "Content-Type: application/json" \
  -d '{"url": "https://picsum.photos/800/600"}'

# Test domain validation
curl -X POST http://localhost:3000/import \
  -H "Content-Type: application/json" \
  -d '{"url": "https://unsplash.com/photo.jpg"}'
```

---

## 🚨 Error Handling

```javascript
app.use((err, req, res, next) => {
  if (err.code === "CLOUD_STORAGE_UPLOAD_ERROR") {
    return res.status(500).json({
      error: "Cloud upload failed",
      provider: err.info?.provider,
    });
  }

  if (err.code === "DOMAIN_BLOCKED") {
    return res.status(403).json({
      error: "Domain is blocked",
      domain: err.info?.domain,
    });
  }

  if (err.code === "DOMAIN_NOT_ALLOWED") {
    return res.status(403).json({
      error: "Domain not allowed",
      allowedDomains: err.info?.allowedDomains,
    });
  }

  if (err.code === "FILE_SIZE_EXCEEDED") {
    return res.status(413).json({
      error: "File too large",
      maxSizeMB: err.info?.maxSizeMB,
    });
  }

  if (err.code === "INVALID_FILE_EXTENSION") {
    return res.status(400).json({
      error: "Invalid file type",
      allowed: err.info?.allowedExtensions,
    });
  }

  res.status(err.status || 500).json({ error: err.message || "Upload failed", code: err.code });
});
```

---

## 🔄 Automatic Cleanup

Files are automatically deleted when `cleanupOnError: true` (default) in these scenarios:

1. **Multer validation errors** (invalid extension, file size limit)
2. **Custom validation errors** (per-extension size limits, domain restrictions)
3. **Controller errors** (when the controller explicitly sets a 4xx status via `res.status(4xx)`)
4. **Cloud upload failures** (already-uploaded cloud files and local files cleaned)

```javascript
app.post("/upload", uploader.single(), (req, res) => {
  if (!processFile(req.file)) {
    return res.status(400).json({ error: "Processing failed" });
  }

  res.json({ success: true });
});
```

**Cleanup behavior:**

- `keepLocalCopy: false` → Local temp file and any uploaded cloud files are deleted on error
- `keepLocalCopy: true` → Both cloud and local files are deleted on error
- No cloud storage → Only local files are deleted on error
- `cleanupOnError: false` (top-level) disables automatic cleanup

---

## 📚 API Reference

### `createUploader(config: UploadConfig)`

Creates an uploader instance.

**Returns:**

- `single()` - Middleware for single file upload
- `multiple()` - Middleware for multiple file uploads
- `config` - The configuration object passed to `createUploader` (pass to `downloadFromUrl`)
- `cloudStorage` - Cloud storage service instance (`null` when disabled)

### `downloadFromUrl(url: string, config: UploadConfig)`

Downloads a file from a URL to local disk with validation and processing. Ignores `cloudStorage`.

**Parameters:**

- `url` - The URL to download from
- `config` - The uploader configuration object (`uploader.config`)

**Returns:** `Promise<UrlDownloadResult>`

```typescript
interface UrlDownloadResult {
  filename: string;
  path: string;
  size: number;
  mimetype: string;
  originalUrl: string;
  finalUrl: string;
}
```

### `asyncHandler(fn: Function)`

Wraps async route handlers to catch errors automatically.

```javascript
import { asyncHandler } from "upload-smith";

app.post(
  "/upload",
  uploader.single(),
  asyncHandler(async (req, res) => {
    await processFile(req.file);
    res.json({ success: true });
  }),
);
```

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📄 License

MIT © [Manan Patel](https://github.com/PatelManan1612/upload-smith)

---

## 🔗 Links

- [npm Package](https://www.npmjs.com/package/upload-smith)
- [GitHub Repository](https://github.com/PatelManan1612/upload-smith)
- [Changelog](CHANGELOG.md)

---

## ☕ Support This Project

If you find **Upload Smith** helpful in your projects, consider supporting its development.

Your support helps maintain and improve this package 🚀

👉 [Buy Me a Coffee](https://buymeacoffee.com/manan_patel)

Thank you for supporting open-source ❤️

---

## 🙏 Acknowledgments

Built on top of the excellent [Multer](https://github.com/expressjs/multer) library and [Sharp](https://github.com/lovell/sharp) for image processing. Cloud storage powered by official SDKs from AWS, Azure, Google Cloud, and Cloudinary.

Made with ❤️ by [Manan Patel](https://github.com/PatelManan1612/upload-smith)
