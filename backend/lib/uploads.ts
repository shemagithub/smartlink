import { mkdir, writeFile } from "fs/promises";
import { join, normalize, resolve, sep } from "path";

const ALLOWED_EXT = new Set(["png", "jpg", "jpeg", "webp", "gif", "svg", "ico"]);

/** Persistent upload root. On HDEV set UPLOAD_DIR=/home/backend-2/shared/uploads */
export function getUploadDir() {
  const fromEnv = process.env.UPLOAD_DIR?.trim();
  if (fromEnv) return fromEnv;
  return join(process.cwd(), "public", "uploads");
}

/** Resolve a public `/uploads/...` URL to an absolute file path, or null if unsafe. */
export function resolveUploadPath(urlPath: string) {
  const cleaned = urlPath.replace(/^\/+/, "").replace(/^uploads\/?/, "");
  if (!cleaned || cleaned.includes("\0")) return null;

  const root = resolve(/*turbopackIgnore: true*/ getUploadDir());
  const absolute = resolve(/*turbopackIgnore: true*/ root, cleaned);
  const prefix = root.endsWith(sep) ? root : root + sep;
  if (absolute !== root && !absolute.startsWith(prefix)) return null;
  // Reject path segments that normalize away (e.g. ..)
  if (normalize(cleaned).split(sep).includes("..")) return null;
  return absolute;
}

export async function saveUploadedImage(
  file: FormDataEntryValue | null | undefined,
  prefix: string,
) {
  if (!(file instanceof File) || file.size === 0) return null;

  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = (file.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "");
  const safeExt = ALLOWED_EXT.has(ext) ? ext : "png";
  const fileName = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
  const dir = getUploadDir();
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
