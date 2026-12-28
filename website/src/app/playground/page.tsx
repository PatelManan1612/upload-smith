"use client";

import { useState } from "react";
import CopyButton from "@/components/CopyButton";
import PlaygroundSelect from "@/components/PlaygroundSelect";
import Image from "next/image";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { buildConfig } from "../api/playground/config.mjs";

type PlaygroundOutput = {
  mode: "executed" | "preview";
  status?: number;
  note?: string;
  config: unknown;
  result?: unknown;
  validation?: unknown;
  error?: string;
};

const defaults = {
  provider: "local",
  mode: "single",
  profile: "custom",
  folder: "none",
  allowed: "all",
  sizeMode: "global",
  sizeMB: 10,
  compress: false,
  quality: 80,
  maxFiles: 5,
  requireFile: true,
  cleanup: true,
  keepLocalCopy: false,
  useCdn: false,
  uploadPath: "",
  allowedDomains: "",
  blockedDomains: "",
  sample: "png",
};

const samples = [
  { id: "png", label: "PNG image" }, { id: "jpg", label: "JPEG image" },
  { id: "webp", label: "WebP image" }, { id: "gif", label: "GIF image" },
  { id: "tiff", label: "TIFF image" }, { id: "pdf", label: "PDF document" },
  { id: "txt", label: "Text file" }, { id: "csv", label: "CSV table" },
  { id: "json", label: "JSON data" },
];
const providers = ["local", "aws", "azure", "gcs", "cloudinary", "ftp", "sftp"];

export default function PlaygroundPage() {
  return (
    <>
      <Header playground />
      <PlaygroundContent />
      <Footer />
    </>
  );
}

function PlaygroundContent() {
  const [form, setForm] = useState(defaults);
  const [output, setOutput] = useState<PlaygroundOutput | null>(null);
  const [loading, setLoading] = useState(false);
  const [batch, setBatch] = useState<{ provider: string; mode?: string; error?: string }[]>([]);
  const [matrixOffset, setMatrixOffset] = useState(0);
  const [matrixResults, setMatrixResults] = useState<string[]>([]);

  const update = <K extends keyof typeof defaults>(
    key: K,
    value: (typeof defaults)[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setOutput(null);
  };

  const run = async () => {
    setLoading(true);
    setOutput(null);
    try {
      const response = await fetch("/api/playground", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      setOutput(data);
    } catch (error) {
      setOutput({ mode: "executed", config: {}, error: String(error) });
    } finally {
      setLoading(false);
    }
  };

  const runProviders = async () => {
    setLoading(true);
    setBatch([]);
    try {
      for (const provider of providers) {
        try {
          const response = await fetch("/api/playground", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...form, provider }),
          });
          const data = await response.json();
          setBatch(previous => [...previous, { provider, mode: data.mode, error: data.error || (!response.ok ? "Request failed" : undefined) }]);
        } catch (error) {
          setBatch(previous => [...previous, { provider, error: String(error) }]);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const matrix = providers.flatMap(provider =>
    ["single", "multiple", "partial", "url"].flatMap(mode =>
      ["none", "extension", "category", "both"].flatMap(folder =>
        ["all", "images", "media", "documents"].map(allowed => ({ provider, mode, folder, allowed }))
      )
    )
  );

  const runMatrix = async () => {
    setLoading(true);
    setMatrixResults([]);
    const end = Math.min(matrixOffset + 25, matrix.length);
    try {
      for (const item of matrix.slice(matrixOffset, end)) {
        let outcome = "Request failed";
        try {
          const response = await fetch("/api/playground", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...form, ...item }),
          });
          const data = await response.json();
          outcome = !response.ok || data.error ? "Request failed"
            : data.mode === "preview" ? (data.validation?.ok && data.validation?.configured ? "Config accepted" : "Config rejected")
            : data.status ? `HTTP ${data.status}` : "Completed";
        } catch {
          outcome = "Request failed";
        }
        setMatrixResults(previous => [...previous, `${item.provider} / ${item.mode} / ${item.folder} / ${item.allowed} — ${outcome}`]);
      }
      setMatrixOffset(end);
    } finally {
      setLoading(false);
    }
  };

  const fieldClass =
    "w-full min-w-0 rounded-xl border border-white/10 bg-surface-2 px-3 py-2.5 text-sm text-white focus:border-accent";
  const labelClass = "mb-2 block text-sm font-medium text-text-muted";

  return (
    <main className="min-h-screen px-4 pb-16 pt-24 sm:px-6 sm:pt-28">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between flex-wrap gap-4 mb-10">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-accent mb-3">
              Interactive sandbox
            </p>
            <h1 className="font-display text-4xl font-black tracking-tight sm:text-5xl">
              Upload <span className="text-accent">Playground</span>
            </h1>
            <p className="text-text-muted mt-2 max-w-2xl">
              Build an UploadConfig, inspect the exact code output, and run local or URL uploads against a real Express pipeline. Cloud providers validate the generated config without making live calls.
            </p>
          </div>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(300px,2fr)_minmax(0,3fr)]">
          <section className="glass min-w-0 space-y-6 rounded-2xl p-4 sm:p-6">
            <div>
              <h2 className="font-display font-bold text-xl mb-2">1. Choose a destination</h2>
              <div className="grid grid-cols-2 gap-2">
                {providers.map(p => <button key={p} type="button" disabled={loading}
                  aria-pressed={form.provider === p}
                  onClick={() => update("provider", p)}
                  className={`min-h-12 rounded-xl border px-3 py-3 text-sm font-bold transition-colors ${form.provider === p ? "border-accent bg-accent/10 text-accent" : "border-white/10 text-text-muted hover:border-white/25 hover:text-white"}`}>
                  {form.provider === p && <span aria-hidden>✓ </span>}
                  {({ local: "Local disk", aws: "AWS S3", azure: "Azure Blob", gcs: "Google Cloud", cloudinary: "Cloudinary", ftp: "FTP", sftp: "SFTP" } as Record<string, string>)[p]}
                </button>)}
              </div>
            </div>
            <div>
              <h2 className="font-display font-bold text-xl mb-2">2. Choose a sample</h2>
              <p className="text-xs text-text-muted mb-3">The runner uses the selected file for local uploads. Change file rules to try accepted and rejected files.</p>
              <div className="grid grid-cols-2 gap-2">
                {samples.map(sample => <button key={sample.id} type="button" disabled={loading}
                  aria-pressed={form.sample === sample.id} onClick={() => update("sample", sample.id)}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${form.sample === sample.id ? "border-accent bg-accent/10 text-accent" : "border-white/10 text-text-muted hover:text-white"}`}>
                  {form.sample === sample.id && <span aria-hidden>✓ </span>}{sample.label}
                </button>)}
              </div>
              {["png", "jpg", "webp", "gif", "tiff"].includes(form.sample) && form.sample !== "tiff" && (
                <Image src={`/playground-assets/sample.${form.sample}`} alt="Mountain landscape sample"
                  width={800} height={480} unoptimized className="mt-3 w-full rounded-xl object-cover" />
              )}
              <a href={`/playground-assets/sample.${form.sample}`} download className="mt-2 inline-block text-xs text-accent hover:underline">
                Download selected sample
              </a>
              <div className="mt-3 flex flex-wrap gap-2">
                {[["Image upload", "png", "single", "images"], ["Wrong file type", "pdf", "single", "images"], ["Partial batch", "png", "partial", "images"]].map(([label, sample, mode, allowed]) =>
                  <button key={label} type="button" disabled={loading} className="rounded-full border border-white/10 px-3 py-1 text-xs text-accent"
                    onClick={() => { setForm(current => ({ ...current, sample, mode, allowed })); setOutput(null); }}>{label}</button>)}
              </div>
            </div>
            <div>
              <h2 className="font-display font-bold text-xl mb-2">3. Configure the upload</h2>
            </div>

            <div>
              <label className={labelClass} htmlFor="mode">Mode</label>
              <PlaygroundSelect id="mode" value={form.mode}
                options={["single", "multiple", "partial", "url"]}
                onChange={value => update("mode", value)} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass} htmlFor="folder">Folder layout</label>
                <PlaygroundSelect id="folder" value={form.folder}
                  options={["none", "extension", "category", "both"]}
                  onChange={value => update("folder", value)} />
              </div>
              <div>
                <label className={labelClass} htmlFor="allowed">Allowed files</label>
                <PlaygroundSelect id="allowed" value={form.allowed}
                  options={["all", "media", "images", "documents"]}
                  onChange={value => update("allowed", value)} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass} htmlFor="sizeMode">Size mode</label>
                <PlaygroundSelect id="sizeMode" value={form.sizeMode}
                  options={["global", "perExtension"]}
                  onChange={value => update("sizeMode", value)} />
              </div>
              <div>
                <label className={labelClass} htmlFor="sizeMB">Max size (MB)</label>
                <input
                  id="sizeMB"
                  type="number"
                  min="0.01"
                  step="0.01"
                  className={fieldClass}
                  value={form.sizeMB}
                  onChange={(e) => update("sizeMB", Number(e.target.value))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass} htmlFor="quality">Quality (1-100)</label>
                <input
                  id="quality"
                  type="number"
                  min="1"
                  max="100"
                  className={fieldClass}
                  value={form.quality}
                  onChange={(e) => update("quality", Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="maxFiles">Max files</label>
                <input
                  id="maxFiles"
                  type="number"
                  min="1"
                  max="20"
                  className={fieldClass}
                  value={form.maxFiles}
                  onChange={(e) => update("maxFiles", Number(e.target.value))}
                />
              </div>
            </div>

            {form.provider !== "local" && (
              <div className="space-y-3">
                <div>
                  <label className={labelClass} htmlFor="uploadPath">Cloud uploadPath</label>
                  <input
                    id="uploadPath"
                    className={fieldClass}
                    placeholder="uploads/images"
                    value={form.uploadPath}
                    onChange={(e) => update("uploadPath", e.target.value)}
                  />
                </div>
                <div className="flex flex-wrap gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.keepLocalCopy}
                      onChange={(e) => update("keepLocalCopy", e.target.checked)}
                    />
                    keepLocalCopy
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.useCdn}
                      onChange={(e) => update("useCdn", e.target.checked)}
                    />
                    useCdn
                  </label>
                </div>
              </div>
            )}

            {form.mode === "url" && (
              <div className="space-y-3">
                <div>
                  <label className={labelClass} htmlFor="allowedDomains">Allowed domains (comma-separated)</label>
                  <input
                    id="allowedDomains"
                    className={fieldClass}
                    placeholder="example.com,cdn.example.com"
                    value={form.allowedDomains}
                    onChange={(e) => update("allowedDomains", e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="blockedDomains">Blocked domains (comma-separated)</label>
                  <input
                    id="blockedDomains"
                    className={fieldClass}
                    placeholder="evil.example.com"
                    value={form.blockedDomains}
                    onChange={(e) => update("blockedDomains", e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-4 text-sm pt-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.compress}
                  onChange={(e) => update("compress", e.target.checked)}
                />
                compressImage
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.requireFile}
                  onChange={(e) => update("requireFile", e.target.checked)}
                />
                requireFile
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.cleanup}
                  onChange={(e) => update("cleanup", e.target.checked)}
                />
                cleanupOnError
              </label>
            </div>

            <button
              type="button"
              onClick={run}
              disabled={loading}
              aria-label="Run playground example"
              className="w-full rounded-xl bg-accent py-3 text-sm font-bold text-bg transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Running..." : "Run example"}
            </button>
            <button type="button" disabled={loading} onClick={runProviders} className="btn-secondary w-full justify-center disabled:opacity-50">
              Run all provider checks
            </button>
            {batch.length > 0 && <ul aria-live="polite" className="space-y-1 text-sm">
              {batch.map(item => <li key={item.provider} className="flex justify-between">
                <span>{item.provider}</span><span className={item.error ? "text-red-400" : "text-text-muted"}>{item.error || (item.mode === "preview" ? "Config preview" : "Local execution")}</span>
              </li>)}
            </ul>}

            <div className="text-xs text-text-muted">
              Sample assets:{" "}
              {["sample.txt", "sample.csv", "sample.json", "sample.png"].map((name) => (
                <a
                  key={name}
                  href={`/playground-assets/${name}`}
                  className="text-accent hover:underline mr-2"
                >
                  {name}
                </a>
              ))}
            </div>
          </section>

          <section aria-label="Playground results" className="glass min-w-0 space-y-6 rounded-2xl p-4 sm:p-6">
            <details className="rounded-xl border border-white/10 p-4 space-y-3">
              <summary className="cursor-pointer font-display text-lg font-bold">Batch combinations</summary>
              <p className="text-sm text-text-muted">Runs provider, mode, folder and file-rule combinations using your other settings. Cloud cases validate configuration only.</p>
              <p className="text-xs text-text-muted">{matrixOffset} of {matrix.length} cases processed</p>
              <div className="flex gap-3">
                <button type="button" disabled={loading || matrixOffset >= matrix.length} onClick={runMatrix} className="btn-secondary disabled:opacity-50">Run next 25</button>
                <button type="button" disabled={loading} onClick={() => { setMatrixOffset(0); setMatrixResults([]); }} className="btn-secondary disabled:opacity-50">Reset</button>
              </div>
              <ul className="max-h-64 overflow-auto space-y-1 text-xs font-mono">{matrixResults.map((result, index) => <li key={index}>{result}</li>)}</ul>
            </details>
            <div>
              <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-accent mb-3">
                Generated configuration
              </h2>
              <pre className="code-surface rounded-xl p-4 overflow-auto text-xs font-mono text-white">
                {JSON.stringify(buildConfig(form), null, 2)}
              </pre>
            </div>
            <details className="space-y-3">
              <summary className="cursor-pointer font-display font-bold text-lg">Developer code</summary>
              <p className="text-xs text-text-muted">Complete Express example. Replace placeholder provider values before using it with a real service.</p>
              <div className="flex justify-end"><CopyButton text={exampleCode(form)} /></div>
              <pre className="code-surface rounded-xl p-4 overflow-auto text-xs font-mono text-white"><code>{exampleCode(form)}</code></pre>
            </details>

            <div aria-live="polite" aria-atomic="true">
            {loading && <p className="text-sm text-text-muted">Running playground checks…</p>}
            {output?.note && (
              <p className="text-sm text-text-muted border border-white/10 rounded-lg p-3">
                {output.note}
              </p>
            )}

            {output?.error && (
              <p className="text-sm text-red-400 border border-red-500/30 rounded-lg p-3">
                {output.error}
              </p>
            )}
            {!loading && !output && <p className="rounded-xl border border-white/10 bg-surface-2 p-4 text-sm text-text-muted">Run an example to see its result here.</p>}
            </div>

            {output?.result !== undefined && (
              <div>
                <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-accent mb-3">
                  Result {output.status ? `(HTTP ${output.status})` : ""}
                </h2>
                <pre className="code-surface rounded-xl p-4 overflow-auto text-xs font-mono text-white">
                  {JSON.stringify(output.result, null, 2)}
                </pre>
              </div>
            )}

            {output?.validation !== undefined && (
              <div>
                <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-accent mb-3">
                  Config validation
                </h2>
                <pre className="code-surface rounded-xl p-4 overflow-auto text-xs font-mono text-white">
                  {JSON.stringify(output.validation, null, 2)}
                </pre>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function exampleCode(form: typeof defaults) {
  const url = form.mode === "url";
  const multiple = form.mode === "multiple" || form.mode === "partial";
  const route = url
    ? `app.use(express.json());\napp.post("/import", async (req, res, next) => {\n  try {\n    res.json(await downloadFromUrl(req.body.url, config));\n  } catch (error) { next(error); }\n});`
    : `app.post("/upload", uploader.${multiple ? "multiple" : "single"}(), (req, res) => {\n  res.json({ files: ${multiple ? "req.files" : "req.file"}, rejected: req.rejectedFiles ?? [] });\n});`;
  return `import express from "express";\nimport { createUploader${url ? ", downloadFromUrl" : ""} } from "upload-smith";\n\nconst app = express();\nconst config = ${JSON.stringify(buildConfig(form), null, 2)};\n${url ? "" : "const uploader = createUploader(config);"}\n\n${route}\n\napp.use((error, req, res, next) => {\n  res.status(error.status ?? 500).json({ message: error.message });\n});\napp.listen(3000);\n`;
}
