import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { auth } from "@/lib/auth";
import { storeFile } from "@/lib/storage";

const MAX_BYTES = 12 * 1024 * 1024;
const MAX_EDGE = 2400;

// Admin image upload. Normalises every image to WebP, max 2400px on the long edge,
// keeping transparency (for cut-out product shots).
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (session?.user.role !== "admin") {
    return Response.json({ error: "Not allowed" }, { status: 403 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file" }, { status: 400 });
  if (!file.type.startsWith("image/")) return Response.json({ error: "Only images can be uploaded" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "Image is larger than 12 MB" }, { status: 400 });

  const folder = ["collections", "editorial"].includes(String(form.get("folder"))) ? String(form.get("folder")) : "products";

  try {
    const input = Buffer.from(await file.arrayBuffer());
    const { data, info } = await sharp(input)
      .rotate() // respect phone camera orientation
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer({ resolveWithObject: true });

    const url = await storeFile(`${folder}/${randomUUID()}.webp`, data, "image/webp");
    return Response.json({ url, width: info.width, height: info.height });
  } catch (err) {
    console.error("Upload failed", err);
    return Response.json({ error: "Could not process this image" }, { status: 500 });
  }
}
