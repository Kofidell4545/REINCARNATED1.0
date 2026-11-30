import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";

/**
 * Stores a file and returns its public URL.
 * - With BLOB_READ_WRITE_TOKEN set (production on Vercel): Vercel Blob.
 * - Otherwise in development: public/uploads on local disk.
 */
export async function storeFile(key: string, body: Buffer, contentType: string): Promise<string> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(key, body, { access: "public", contentType, addRandomSuffix: false });
    return blob.url;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("File storage is not configured. Set BLOB_READ_WRITE_TOKEN.");
  }
  const dest = path.join(process.cwd(), "public", "uploads", key);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, body);
  return `/uploads/${key}`;
}
