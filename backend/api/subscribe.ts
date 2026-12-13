import { NextResponse } from "next/server";
import { prisma } from "@backend/lib/db";
import {
  sendSubscribeAdminAlert,
  sendSubscribeWelcomeEmail,
} from "@backend/lib/mail";

function wantsJson(request: Request) {
  const accept = request.headers.get("accept") || "";
  const contentType = request.headers.get("content-type") || "";
  return accept.includes("application/json") || contentType.includes("application/json");
}

function redirectWith(request: Request, status: "ok" | "invalid" | "error" | "exists") {
  const url = new URL(request.url);
  const referer = request.headers.get("referer");
  let target = "/";
  try {
    if (referer) {
      const ref = new URL(referer);
      if (ref.origin === url.origin) {
        target = `${ref.pathname}${ref.search}` || "/";
      }
    }
  } catch {
    // keep home
  }
  const next = new URL(target, url.origin);
  next.searchParams.set("subscribe", status);
  return NextResponse.redirect(next);
}

function respond(
  request: Request,
  status: "ok" | "invalid" | "error" | "exists",
  payload: Record<string, unknown>,
  httpStatus = 200,
) {
  if (wantsJson(request)) {
    return NextResponse.json({ status, ...payload }, { status: httpStatus });
  }
  return redirectWith(request, status);
}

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
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!valid) {
      return respond(
        request,
        "invalid",
        { error: "Enter a valid email address." },
        400,
      );
    }

    const existing = await prisma.subscriber.findUnique({ where: { email } });
    const isNew = !existing;

    await prisma.subscriber.upsert({
      where: { email },
      update: { active: true },
      create: { email, active: true },
    });

    // Welcome the subscriber (and notify the store) without blocking the UX on SMTP lag.
    const mailJobs = [
      sendSubscribeWelcomeEmail({ to: email }).catch((error) => {
        console.error("[subscribe] welcome email", error);
        return { ok: false as const, error: String(error) };
      }),
      sendSubscribeAdminAlert({ email, isNew }).catch((error) => {
        console.error("[subscribe] admin alert", error);
        return { ok: false as const, error: String(error) };
      }),
    ];

    // Prefer awaiting so production logs show SMTP outcome before the response.
    const [welcome] = await Promise.all(mailJobs);
    const mailed = Boolean(welcome && "ok" in welcome && welcome.ok);

    return respond(request, isNew ? "ok" : "exists", {
      ok: true,
      email,
      isNew,
      mailed,
      message: isNew
        ? mailed
          ? "Subscribed. Check your inbox for a confirmation email."
          : "Subscribed. Confirmation email could not be sent right now — you're still on the list."
        : mailed
          ? "You're already subscribed. We sent another confirmation email."
          : "You're already on the list.",
    });
  } catch (error) {
    console.error("[subscribe]", error);
    return respond(
      request,
      "error",
      { error: "Could not subscribe right now. Please try again." },
      500,
    );
  }
}
