import { NextResponse } from "next/server";
import { isXentriPayConfigured } from "@backend/lib/xentripay";

/** Public readiness probe — never returns secret values. */
export async function GET() {
  const hasDb = Boolean(process.env.DATABASE_URL?.trim());
  const hasXentri = isXentriPayConfigured();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");

  return NextResponse.json({
    ok: hasDb && hasXentri,
    siteUrl: siteUrl || null,
    database: hasDb,
    xentripay: hasXentri,
    hint: hasXentri
      ? null
      : "XENTRIPAY_API_KEY is missing at runtime. In HDEV Environment, uncheck Build time for XENTRIPAY_* vars, Save, and Restart web.",
  });
}
