import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

import { buildConfig } from "./config.mjs";
export { buildConfig } from "./config.mjs";

const SAMPLES = {
  png: ["sample.png", "image/png"],
  jpg: ["sample.jpg", "image/jpeg"],
  webp: ["sample.webp", "image/webp"],
  gif: ["sample.gif", "image/gif"],
  tiff: ["sample.tiff", "image/tiff"],
  pdf: ["sample.pdf", "application/pdf"],
  txt: ["sample.txt", "text/plain"],
  csv: ["sample.csv", "text/csv"],
  json: ["sample.json", "application/json"],
};

function findRoot() {
  const candidates = [process.cwd(), path.resolve(process.cwd(), "..")];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "dist", "cjs", "index.js"))) {
      return dir;
    }
  }
  return candidates[0];
}

async function loadDependencies() {
  const root = findRoot();
  const require = createRequire(pathToFileURL(path.join(root, "package.json")));
  const api = require(path.join(root, "dist", "cjs", "index.js"));
  return { api, express: require("express") };
}

function startFileServer(payload, filename) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      if (req.url === `/${filename}`) {
        res.writeHead(200, {
          "Content-Type": "application/octet-stream",
          "Content-Length": payload.length,
        });
        res.end(payload);
        return;
      }
      res.writeHead(404);
      res.end();
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${port}`,
        close: () => new Promise((r) => server.close(() => r())),
      });
    });
  });
}

function startApp(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () => new Promise((r) => server.close(() => r())),
      });
    });
  });
}

function removeDir(dir) {
  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      return;
    } catch (error) {
      lastError = error;
    }
  }
  if (lastError) console.warn("Playground cleanup failed:", lastError.message);
}

function sanitize(value, tempDir) {
  if (typeof value === "string") {
    return value.split(tempDir).join("playground-uploads");
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitize(item, tempDir));
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      out[key] = sanitize(item, tempDir);
    }
    return out;
  }
  return value;
}

export async function runCase(input = {}) {
  const config = buildConfig(input);
  const { api, express } = await loadDependencies();

  if (config.cloudStorage) {
    let validation;
    try {
      const service = new api.CloudStorageService(config.cloudStorage);
      validation = {
        ok: true,
        provider: service.getProvider(),
        configured: service.isConfigured(),
      };
    } catch (error) {
      validation = {
        ok: false,
        code: error.code || "CLOUD_STORAGE_CONFIG_ERROR",
        message: error.message,
      };
    }
    return {
      mode: "preview",
      note: "Cloud provider calls are disabled in the public playground. Credentials are placeholders; the generated config is validated against the real provider contract.",
      config,
      validation,
    };
  }

  const mode = ["single", "multiple", "partial", "url"].includes(input.mode)
    ? input.mode
    : "single";
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "upload-smith-play-"));
  const sample = Object.hasOwn(SAMPLES, input.sample) ? input.sample : "png";
  const [filename, mime] = SAMPLES[sample];
  const assets = [
    path.join(process.cwd(), "public", "playground-assets"),
    path.join(process.cwd(), "website", "public", "playground-assets"),
  ].find(dir => fs.existsSync(path.join(dir, filename)));
  if (!assets) throw new Error("Playground sample assets are unavailable");
  const payload = fs.readFileSync(path.join(assets, filename));
  let fileServer;
  let appServer;

  try {
    config.folderConfig = {
      ...(config.folderConfig || {}),
      basePath: tempDir,
    };

    fileServer = await startFileServer(payload, filename);

    if (mode === "url") {
      const result = await api.downloadFromUrl(
        `${fileServer.baseUrl}/${filename}`,
        config,
      );
      return {
        mode: "executed",
        config: sanitize(config, tempDir),
        result: sanitize(result, tempDir),
      };
    }

    const uploader = api.createUploader(config);
    const app = express();
    app.post(
      "/upload",
      mode === "single" ? uploader.single() : uploader.multiple(),
      (req, res) => {
        res.json({
          file: req.file || null,
          files: req.files || [],
          rejectedFiles: req.rejectedFiles || [],
        });
      },
    );
    app.use((err, req, res, next) => {
      if (res.headersSent) return next(err);
      res
        .status(err.status || 500)
        .json(err.toJSON ? err.toJSON() : { message: err.message });
    });

    appServer = await startApp(app);
    const form = new FormData();
    form.append(
      config.fieldName,
      new Blob([payload], { type: mime }),
      filename,
    );
    if (mode === "partial") {
      form.append(
        config.fieldName,
        new Blob(["reject me"], { type: "application/octet-stream" }),
        "rejected.exe",
      );
    }

    const response = await fetch(`${appServer.baseUrl}/upload`, {
      method: "POST",
      body: form,
    });
    const body = await response.json();
    return {
      mode: "executed",
      status: response.status,
      config: sanitize(config, tempDir),
      result: sanitize(body, tempDir),
    };
  } finally {
    if (appServer) await appServer.close();
    if (fileServer) await fileServer.close();
    removeDir(tempDir);
  }
}
