import { NextResponse } from "next/server";
import { prisma } from "@backend/lib/db";

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    let email = "";

    if (contentType.includes("application/json")) {
      const body = (await request.json()) as { email?: string };
      email = String(body.email || "");
    } else {
      const form = await request.formData();
      email = String(form.get("email") || "");
    }

    email = email.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      return NextResponse.redirect(new URL("/?subscribe=invalid", request.url));
    }

    await prisma.subscriber.upsert({
      where: { email },
      update: { active: true },
      create: { email, active: true },
    });

    return NextResponse.redirect(new URL("/?subscribe=ok", request.url));
  } catch (error) {
    console.error("[subscribe]", error);
    return NextResponse.redirect(new URL("/?subscribe=error", request.url));
  }
}
