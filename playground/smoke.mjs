import { runCase } from "./run-case.mjs";

const cases = [
  { provider: "local", mode: "single", folder: "none", allowed: "all", sizeMB: 10, compress: false, quality: 80 },
  { provider: "local", mode: "multiple", folder: "both", allowed: "media", sizeMB: 10, compress: false, quality: 80, maxFiles: 5 },
  { provider: "local", mode: "partial", folder: "extension", allowed: "media", sizeMB: 10, compress: false, quality: 80 },
  { provider: "local", mode: "url", folder: "category", allowed: "documents", sizeMB: 10, compress: false, quality: 80 },
  { provider: "aws", mode: "single", folder: "none", allowed: "all", sizeMB: 10, compress: false, quality: 80 },
  { provider: "azure", mode: "multiple", folder: "none", allowed: "all", sizeMB: 10, compress: false, quality: 80 },
  { provider: "gcs", mode: "partial", folder: "none", allowed: "all", sizeMB: 10, compress: false, quality: 80 },
  { provider: "cloudinary", mode: "single", folder: "none", allowed: "images", sizeMB: 10, compress: true, quality: 75 },
  { provider: "ftp", mode: "single", folder: "none", allowed: "all", sizeMB: 10, compress: false, quality: 80 },
  { provider: "sftp", mode: "single", folder: "none", allowed: "all", sizeMB: 10, compress: false, quality: 80 },
];

for (const input of cases) {
  const output = await runCase(input);
  console.log(
    `${input.provider}/${input.mode}: ${output.mode}` +
      (output.status ? ` (HTTP ${output.status})` : "") +
      (output.validation ? ` valid=${output.validation.ok}` : ""),
  );
}
