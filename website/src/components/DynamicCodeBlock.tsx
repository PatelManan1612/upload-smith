"use client";

import { useState } from "react";
import { ChevronDown, Check, Copy, Code2, Cloud, HardDrive, Zap, Globe } from "lucide-react";

const EXAMPLES = {
  aws: {
    title: "AWS S3 Implementation",
    icon: <Cloud className="w-4 h-4 text-orange-400" />,
    code: `import express from "express";
import { createUploader, type CloudStorageFile } from "upload-smith";

const app = express();

const upload = createUploader({
  fieldName: "file",
  allowedExtensions: ["jpg", "png", "pdf"],
  cloudStorage: {
    enabled: true,
    provider: "aws",
    aws: {
      region: process.env.AWS_REGION!,
      bucket: process.env.AWS_BUCKET!,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
    },
    keepLocalCopy: false
  }
});

app.post("/upload", upload.single(), (req, res) => {
  const file = req.file as CloudStorageFile;
  res.json({ cloudUrl: file.cloudUrl, publicUrl: file.publicUrl });
});

app.listen(3000);`
  },
  azure: {
    title: "Azure Blob Storage",
    icon: <Cloud className="w-4 h-4 text-blue-400" />,
    code: `import express from "express";
import { createUploader, type CloudStorageFile } from "upload-smith";

const app = express();

const upload = createUploader({
  fieldName: "assets",
  multiple: true,
  cloudStorage: {
    enabled: true,
    provider: "azure",
    azure: {
      connectionString: process.env.AZURE_STORAGE_CONNECTION_STRING!,
      containerName: "uploads",
      publicAccessLevel: "blob"
    },
    keepLocalCopy: false
  }
});

app.post("/azure-upload", upload.multiple(), (req, res) => {
  const files = req.files as CloudStorageFile[];
  res.json({ files: files.map(f => f.cloudUrl) });
});

app.listen(3000);`
  },
  gcs: {
    title: "Google Cloud (GCS)",
    icon: <Cloud className="w-4 h-4 text-blue-500" />,
    code: `import express from "express";
import { createUploader, type CloudStorageFile } from "upload-smith";

const app = express();

const upload = createUploader({
  fieldName: "image",
  cloudStorage: {
    enabled: true,
    provider: "gcs",
    gcs: {
      projectId: process.env.GCP_PROJECT_ID!,
      keyFilename: "./service-account.json",
      bucket: "my-bucket",
      predefinedAcl: "publicRead"
    },
    uploadPath: "uploads",
    keepLocalCopy: false
  }
});

app.post("/gcs-upload", upload.single(), (req, res) => {
  const file = req.file as CloudStorageFile;
  res.json({ cloudUrl: file.cloudUrl });
});

app.listen(3000);`
  },
  cloudinary: {
    title: "Cloudinary (Images/Video)",
    icon: <Zap className="w-4 h-4 text-indigo-400" />,
    code: `import express from "express";
import { createUploader, type CloudStorageFile } from "upload-smith";

const app = express();

const upload = createUploader({
  fieldName: "media",
  cloudStorage: {
    enabled: true,
    provider: "cloudinary",
    cloudinary: {
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
      api_key: process.env.CLOUDINARY_API_KEY!,
      api_secret: process.env.CLOUDINARY_API_SECRET!,
      folder: "user_uploads"
    },
    keepLocalCopy: false
  }
});

app.post("/cloudinary-upload", upload.single(), (req, res) => {
  const file = req.file as CloudStorageFile;
  res.json({ cloudUrl: file.cloudUrl });
});

app.listen(3000);`
  },
  ftp: {
    title: "FTP / SFTP Server",
    icon: <HardDrive className="w-4 h-4 text-green-400" />,
    code: `import express from "express";
import { createUploader, type CloudStorageFile } from "upload-smith";

const app = express();

const upload = createUploader({
  fieldName: "doc",
  cloudStorage: {
    enabled: true,
    provider: "sftp",
    sftp: {
      host: "sftp.example.com",
      username: "admin",
      password: "secure-password",
      remotePath: "/uploads/data"
    },
    keepLocalCopy: false
  }
});

app.post("/sftp-upload", upload.single(), (req, res) => {
  const file = req.file as CloudStorageFile;
  res.json({ cloudPath: file.cloudPath, cloudProvider: file.cloudProvider });
});

app.listen(3000);`
  },
  local: {
    title: "Local Disk Only",
    icon: <HardDrive className="w-4 h-4 text-slate-400" />,
    code: `import express from "express";
import { createUploader } from "upload-smith";

const app = express();

const upload = createUploader({
  fieldName: "file",
  folderConfig: {
    basePath: "storage/raw",
    byExtension: true,
    byCategory: true,
    extensionMap: {
      jpg: "images",
      png: "images",
      pdf: "documents"
    }
  },
  compressImage: true,
  imageQuality: 80
});

app.post("/upload", upload.single(), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "File required" });
  res.json({ path: req.file.path, filename: req.file.filename });
});

app.listen(3000);`
  },
  url: {
    title: "URL Direct Import",
    icon: <Globe className="w-4 h-4 text-pink-400" />,
    code: `import express from "express";
import { createUploader, downloadFromUrl } from "upload-smith";

const app = express();

app.use(express.json());

const upload = createUploader({
  fieldName: "file",
  allowedExtensions: ["jpg", "png"],
  folderConfig: { basePath: "storage/imports" },
  urlUpload: {
    enabled: true,
    maxSizeMB: 100,
    allowedDomains: ["images.unsplash.com", "github.com"],
    timeout: 60000
  }
});

app.post("/import", async (req, res, next) => {
  try {
    const result = await downloadFromUrl(req.body.url, upload.config);
    res.json({ path: result.path, filename: result.filename, size: result.size });
  } catch (err) {
    next(err);
  }
});

app.listen(3000);`
  }
};

export default function DynamicCodeBlock() {
  const [selected, setSelected] = useState<keyof typeof EXAMPLES>("aws");
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(EXAMPLES[selected].code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="relative min-w-0">
      
      <div className="code-surface relative rounded-4xl overflow-hidden">
        {/* Code Header with Dropdown */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#11140c] border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-[#ff5f56]" />
            <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
            <div className="w-3 h-3 rounded-full bg-[#27c93f]" />
          </div>

          <div className="relative">
            <button 
              onClick={() => setIsOpen(!isOpen)}
              aria-expanded={isOpen}
              className="flex items-center gap-3 px-4 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[11px] font-mono text-white hover:bg-white/10 transition-all active:scale-95"
            >
              <div className="flex items-center gap-2">
                {EXAMPLES[selected].icon}
                <span className="uppercase tracking-widest font-black">{selected}</span>
              </div>
              <ChevronDown className={`w-3 h-3 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
              <div className="absolute top-full right-0 mt-2 w-56 bg-[#16161e] border border-white/10 rounded-2xl shadow-2xl py-2 z-50 animate-fade-in-up">
                {(Object.keys(EXAMPLES) as Array<keyof typeof EXAMPLES>).map((key) => (
                  <button
                    key={key}
                    onClick={() => {
                      setSelected(key);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-[11px] font-mono text-left transition-colors hover:bg-white/5 ${selected === key ? 'text-accent' : 'text-text-muted hover:text-white'}`}
                  >
                    {EXAMPLES[key].icon}
                    <span className="uppercase tracking-widest font-bold">{key}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          
          <button 
            onClick={copyToClipboard}
            aria-label={copied ? "Copied" : "Copy example code"}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-white/5 text-text-muted hover:text-white transition-all active:scale-90"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-accent" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Code Body */}
        <div className="overflow-auto whitespace-pre p-4 font-mono text-[13px] leading-[1.8] selection:bg-accent selection:text-black sm:p-8 h-100 custom-scrollbar">
          {EXAMPLES[selected].code.split('\n').map((line, i) => (
            <div key={i} className="flex gap-6 group/line">
              <span className="w-6 text-white/10 text-right select-none group-hover/line:text-accent/30 transition-colors">{i + 1}</span>
              <span className="text-white/90">{line}</span>
            </div>
          ))}
        </div>

        {/* Info Area */}
        <div className="px-8 py-4 bg-accent/5 border-t border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
             <span className="text-[10px] uppercase tracking-[0.2em] font-black text-accent/80">
               {EXAMPLES[selected].title}
             </span>
          </div>
          <span className="flex items-center gap-2 text-[10px] text-text-muted">
            TypeScript <Code2 className="w-4 h-4 text-white/30" />
          </span>
        </div>
      </div>
    </div>
  );
}
