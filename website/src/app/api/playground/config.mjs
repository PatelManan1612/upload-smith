const ALLOWED = {
  all: undefined,
  media: ["jpg", "jpeg", "png", "webp", "gif", "tiff", "mp4"],
  images: ["jpg", "jpeg", "png", "webp", "gif", "tiff"],
  documents: ["pdf", "doc", "docx", "txt", "csv", "json"],
};

const EXTENSION_MAP = {
  jpg: "images",
  jpeg: "images",
  png: "images",
  webp: "images",
  gif: "images",
  tiff: "images",
  json: "documents",
  pdf: "documents",
  doc: "documents",
  docx: "documents",
  txt: "documents",
  csv: "documents",
};

const PROVIDER_DEFAULTS = {
  aws: {
    region: "us-east-1",
    bucket: "playground-bucket",
    accessKeyId: "PLAYGROUND_ACCESS_KEY",
    secretAccessKey: "PLAYGROUND_SECRET_KEY",
  },
  azure: {
    accountName: "playgroundaccount",
    accountKey: "PLAYGROUND_ACCOUNT_KEY",
    containerName: "uploads",
  },
  gcs: {
    projectId: "playground-project",
    bucket: "playground-bucket",
    keyFilename: "./service-account.json",
  },
  cloudinary: {
    cloud_name: "playground-cloud",
    api_key: "PLAYGROUND_API_KEY",
    api_secret: "PLAYGROUND_API_SECRET",
    folder: "playground",
  },
  sftp: {
    host: "sftp.example.com",
    username: "demo",
    privateKey: "./id_rsa",
    remotePath: "/uploads",
  },
  ftp: {
    host: "ftp.example.com",
    username: "demo",
    password: "demo",
    remotePath: "/uploads",
  },
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function buildConfig(input = {}) {
  const provider =
    input.provider === "local" || PROVIDER_DEFAULTS[input.provider]
      ? input.provider
      : "local";
  const mode = ["single", "multiple", "partial", "url"].includes(input.mode)
    ? input.mode
    : "single";
  const folder = ["none", "extension", "category", "both"].includes(input.folder)
    ? input.folder
    : "none";
  const sizeMode = input.sizeMode === "perExtension" ? "perExtension" : "global";
  const sizeMB = clamp(Number(input.sizeMB) || 10, 0.01, 100);
  const multiple = mode === "multiple" || mode === "partial";

  const config = {
    fieldName: "file",
    multiple,
    requireFile: input.requireFile !== false,
    cleanupOnError: input.cleanup !== false,
    compressImage: Boolean(input.compress),
    imageQuality: clamp(Number(input.quality) || 80, 1, 100),
  };

  if (ALLOWED[input.allowed]) {
    config.allowedExtensions = ALLOWED[input.allowed];
  }

  if (multiple) {
    config.maxFiles = clamp(Number(input.maxFiles) || 5, 1, 20);
  }

  if (mode === "partial") {
    config.partialUpload = true;
  }

  if (folder !== "none") {
    config.folderConfig = { basePath: "playground-uploads" };
    if (folder === "extension" || folder === "both") {
      config.folderConfig.byExtension = true;
    }
    if (folder === "category" || folder === "both") {
      config.folderConfig.byCategory = true;
      config.folderConfig.extensionMap = EXTENSION_MAP;
    }
  }

  if (sizeMode === "perExtension") {
    config.sizeConfig = {
      enabled: true,
      defaultMB: sizeMB,
      perExtensionMB: {
        png: Math.max(0.01, sizeMB / 2),
        jpg: Math.max(0.01, sizeMB / 2),
        pdf: sizeMB,
      },
    };
  } else {
    config.sizeConfig = { enabled: false, defaultMB: sizeMB };
  }

  config.urlUpload = {
    enabled: true,
    maxSizeMB: sizeMB,
    timeout: 3000,
  };

  const domains = (value) =>
    typeof value === "string" && value.trim()
      ? value.split(",").map((d) => d.trim()).filter(Boolean)
      : undefined;

  if (domains(input.allowedDomains)) {
    config.urlUpload.allowedDomains = domains(input.allowedDomains);
  }
  if (domains(input.blockedDomains)) {
    config.urlUpload.blockedDomains = domains(input.blockedDomains);
  }

  if (provider !== "local") {
    config.cloudStorage = {
      enabled: true,
      provider,
      [provider]: { ...PROVIDER_DEFAULTS[provider] },
      keepLocalCopy: input.keepLocalCopy !== false,
      useCdn: Boolean(input.useCdn),
    };
    if (typeof input.uploadPath === "string" && input.uploadPath.trim()) {
      config.cloudStorage.uploadPath = input.uploadPath.trim();
    }
    config.cloudStorage.metadata = { source: "playground" };
  }

  return config;
}

