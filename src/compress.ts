import sharp from "sharp";
import fs from "fs";
import path from "path";

const SUPPORTED_IMAGE_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "tiff",
  "gif",
];
const IMAGE_MIMETYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/tiff",
  "image/gif",
];

export function isCompressibleImage(file: Express.Multer.File): boolean {
  const ext = path.extname(file.originalname).replace(".", "").toLowerCase();

  // Primary check: extension
  if (SUPPORTED_IMAGE_EXTENSIONS.includes(ext)) {
    // Secondary safety check: mimetype (if available)
    if (file.mimetype) {
      return IMAGE_MIMETYPES.includes(file.mimetype);
    }
    return true;
  }

  // Check mimetype as fallback
  if (file.mimetype && IMAGE_MIMETYPES.includes(file.mimetype)) {
    return true;
  }

  return false;
}

export async function compressImage(file: Express.Multer.File, quality = 80) {
  // Skip if not an image
  if (!isCompressibleImage(file)) {
    return;
  }

  try {
    const ext = path.extname(file.filename).replace(".", "").toLowerCase();
    const formats: Record<string, keyof sharp.FormatEnum> = {
      jpg: "jpeg", jpeg: "jpeg", png: "png", webp: "webp",
      gif: "gif", tiff: "tiff", tif: "tiff",
    };
    const format = formats[ext];
    if (!format) return;
    const compressedPath = path.join(
      path.dirname(file.path),
      `${path.parse(file.path).name}-compressed.${ext}`,
    );

    // Reading first releases the original file before replacement on Windows.
    const input = await fs.promises.readFile(file.path);
    const result = await sharp(input).toFormat(format, { quality }).toBuffer();
    await fs.promises.writeFile(compressedPath, result);
    try {
      await fs.promises.unlink(file.path);
    } catch (error) {
      await fs.promises.unlink(compressedPath).catch(() => {});
      throw error;
    }
    file.path = compressedPath;
    file.filename = path.basename(compressedPath);
    file.size = result.length;
    file.mimetype = `image/${format}`;
  } catch (error) {
    // If compression fails, keep the original file
    console.error(`Failed to compress image ${file.originalname}:`, error);
  }
}
