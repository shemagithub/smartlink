import { NextResponse } from "next/server";
import { getCheckoutConfig } from "@backend/lib/settings";

export async function GET() {
  const config = await getCheckoutConfig();
  return NextResponse.json(config);
}
