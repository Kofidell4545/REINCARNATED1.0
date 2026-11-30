// Client-side helpers for admin image uploads.

export type UploadedImage = { url: string; width: number; height: number };

const MAX_EDGE = 2400;

/**
 * Downscale large photos in the browser before upload (phone photos can be 10MB+).
 * PNG/WebP keep transparency; others go to JPEG.
 */
async function downscale(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file; // e.g. HEIC in some browsers: let the server try
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 4 * 1024 * 1024) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const keepAlpha = file.type === "image/png" || file.type === "image/webp";
  const type = keepAlpha ? "image/webp" : "image/jpeg";
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), type, 0.92));
}

export async function uploadImage(file: File, folder: "products" | "collections" | "editorial" = "products"): Promise<UploadedImage> {
  const body = new FormData();
  body.append("file", await downscale(file), file.name);
  body.append("folder", folder);
  const res = await fetch("/api/admin/uploads", { method: "POST", body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Upload failed");
  return json as UploadedImage;
}
