import { mkdir, writeFile } from "fs/promises";
import { join } from "path";

const ALLOWED_EXT = new Set(["png", "jpg", "jpeg", "webp", "gif", "svg", "ico"]);

export async function saveUploadedImage(
  file: FormDataEntryValue | null | undefined,
  prefix: string,
) {
  if (!(file instanceof File) || file.size === 0) return null;

  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = (file.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "");
  const safeExt = ALLOWED_EXT.has(ext) ? ext : "png";
  const fileName = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
  const dir = join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, fileName), bytes);
  return `/uploads/${fileName}`;
}

export async function saveUploadedImages(
  files: FormDataEntryValue[],
  prefix: string,
) {
  const urls: string[] = [];
  for (const file of files) {
    const url = await saveUploadedImage(file, prefix);
    if (url) urls.push(url);
  }
  return urls;
}

export function isLocalUpload(url: string) {
  return url.startsWith("/uploads/") || url.startsWith("/smartlink-logo");
}
