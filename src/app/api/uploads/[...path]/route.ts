import { createReadStream, existsSync, statSync } from "fs";
import { extname } from "path";
import { Readable } from "stream";
import { NextRequest, NextResponse } from "next/server";
import { resolveUploadPath } from "@backend/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await context.params;
  const relative = (segments || []).join("/");
  const absolute = resolveUploadPath(relative);

  if (!absolute || !existsSync(absolute)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const stat = statSync(absolute);
  if (!stat.isFile()) {
    return new NextResponse("Not found", { status: 404 });
  }

  const stream = createReadStream(absolute);
  const body = Readable.toWeb(stream) as ReadableStream;
  const contentType = MIME[extname(absolute).toLowerCase()] || "application/octet-stream";

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(stat.size),
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
