import "server-only";
import nodemailer from "nodemailer";
import { getStoreCompany } from "@backend/lib/settings";
import type { ReceiptItem } from "@backend/lib/receipt-pdf";

function receiptNumberFromOrderId(orderId: string) {
  const digits = orderId.replace(/\D/g, "").slice(-6) || "1";
  return digits.padStart(6, "0");
}

export type MailAttachment = {
  filename: string;
  content: Buffer;
  contentType?: string;
};

export type MailPayload = {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: MailAttachment[];
};

function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

function smtpConfigured() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!host || !user || !pass) return false;
  if ([host, user, pass].some((value) => value === "..." || value === "your-smtp-password")) {
    return false;
  }
  return true;
}

async function getTransporter() {
  if (!smtpConfigured()) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  const secure =
    process.env.SMTP_SECURE === "true" ||
    port === 465 ||
    process.env.SMTP_SECURE === "1";

  const host = process.env.SMTP_HOST!.trim();
  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    connectionTimeout: 20_000,
    greetingTimeout: 20_000,
    socketTimeout: 30_000,
    tls: {
      // Localhost SMTP still presents the server hostname on the cert.
      servername:
        process.env.SMTP_TLS_SERVERNAME?.trim() ||
        (host === "localhost" || host === "127.0.0.1"
          ? "node1.hdevtech.cloud"
          : host),
      minVersion: "TLSv1.2",
      rejectUnauthorized: process.env.SMTP_TLS_REJECT_UNAUTHORIZED !== "false",
    },
  });
}

function formatMoney(amount: number) {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    maximumFractionDigits: 0,
  }).format(amount);
}

function statusLabel(status: string) {
  switch (status) {
    case "pending":
      return "Pending";
    case "confirmed":
      return "Confirmed";
    case "preparing":
      return "Preparing";
    case "ready":
      return "Ready for pickup / dispatch";
    case "delivered":
      return "Delivered";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapHtml(input: {
  title: string;
  eyebrow?: string;
  body: string;
  companyName: string;
  ctaLabel?: string;
  ctaHref?: string;
}) {
  const cta =
    input.ctaLabel && input.ctaHref
      ? `<p style="margin:28px 0 8px;">
           <a href="${input.ctaHref}" style="display:inline-block;background:#4c3e91;color:#ffffff;text-decoration:none;padding:14px 22px;border-radius:999px;font-weight:700;font-size:14px;">
             ${escapeHtml(input.ctaLabel)}
           </a>
         </p>`
      : "";

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(input.title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f1f8;font-family:Arial,Helvetica,sans-serif;color:#1f1630;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e6e0ef;box-shadow:0 10px 30px rgba(91,45,142,0.08);">
        <tr>
          <td style="background:linear-gradient(135deg,#5b2d8e 0%,#3b1a63 100%);padding:22px 28px;">
            <p style="margin:0;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:rgba(255,255,255,0.75);font-weight:700;">
              ${escapeHtml(input.eyebrow || input.companyName)}
            </p>
            <h1 style="margin:8px 0 0;font-size:24px;line-height:1.25;color:#ffffff;">${escapeHtml(input.title)}</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:28px;font-size:15px;line-height:1.6;color:#2a2238;">
            ${input.body}
            ${cta}
          </td>
        </tr>
        <tr>
          <td style="padding:0 28px 24px;font-size:12px;line-height:1.5;color:#7a708f;border-top:1px solid #f0ebf6;">
            <p style="margin:18px 0 0;">This is an automated message from ${escapeHtml(input.companyName)}.</p>
            <p style="margin:6px 0 0;"><a href="${siteUrl()}" style="color:#5b2d8e;text-decoration:none;">${siteUrl()}</a></p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function sendMail(payload: MailPayload) {
  const company = await getStoreCompany();
  const from =
    process.env.SMTP_FROM ||
    `"${company.name}" <${process.env.SMTP_USER || company.email || "noreply@smartlink.rw"}>`;

  const transporter = await getTransporter();
  if (!transporter) {
    console.info("[mail:dev]", {
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      attachments: payload.attachments?.map((file) => file.filename),
    });
    if (process.env.NODE_ENV === "production") {
      return {
        ok: false as const,
        mode: "unconfigured" as const,
        error: "SMTP is not configured in production.",
      };
    }
    return { ok: true as const, mode: "dev-log" as const };
  }

  try {
    const info = await transporter.sendMail({
      from,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
      attachments: payload.attachments?.map((file) => ({
        filename: file.filename,
        content: file.content,
        contentType: file.contentType || "application/pdf",
      })),
    });
    return {
      ok: true as const,
      mode: "smtp" as const,
      messageId: info.messageId,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "SMTP send failed.";
    console.error("[mail:smtp]", message, { to: payload.to, subject: payload.subject });
    return { ok: false as const, mode: "smtp-error" as const, error: message };
  }
}

export async function sendSubscribeWelcomeEmail(input: { to: string }) {
  const company = await getStoreCompany();
  const brand = company.shortName || company.name;
  const subject = `You're subscribed to ${brand} deal alerts`;
  const text = `Thanks for subscribing to ${company.name}.\n\nYou'll get email alerts for new phones, laptops, accessories, and special offers.\n\nShop now: ${siteUrl()}/shop\n\n— ${company.name}\n${company.phones[0] || ""}`;
  const html = wrapHtml({
    title: "You're on the list",
    eyebrow: "Deal alerts",
    companyName: company.name,
    ctaLabel: "Browse devices",
    ctaHref: `${siteUrl()}/shop`,
    body: `<p style="margin:0 0 14px;">Thanks for subscribing.</p>
      <p style="margin:0 0 16px;">We'll email you clear updates when new phones, laptops, accessories, and special offers land at <strong>${escapeHtml(company.name)}</strong>.</p>
      <p style="margin:0;color:#6b6280;">You can shop anytime at <a href="${siteUrl()}" style="color:#5b2d8e;text-decoration:none;">${escapeHtml(siteUrl().replace(/^https?:\/\//, ""))}</a>. Questions? Call ${escapeHtml(company.phones[0] || "our store")}.</p>`,
  });
  return sendMail({ to: input.to, subject, html, text });
}

export async function sendSubscribeAdminAlert(input: { email: string; isNew: boolean }) {
  const company = await getStoreCompany();
  const to =
    process.env.ADMIN_EMAIL?.trim() ||
    company.email?.trim() ||
    process.env.SMTP_USER?.trim();
  if (!to) return { ok: false as const, mode: "unconfigured" as const, error: "No admin email." };

  const subject = input.isNew
    ? `New newsletter subscriber: ${input.email}`
    : `Subscriber re-activated: ${input.email}`;
  const text = `${input.isNew ? "New" : "Returning"} subscriber: ${input.email}\nStore: ${company.name}\nTime: ${new Date().toISOString()}`;
  const html = wrapHtml({
    title: input.isNew ? "New subscriber" : "Subscriber re-activated",
    eyebrow: "Newsletter",
    companyName: company.name,
    ctaLabel: "Open subscribers",
    ctaHref: `${siteUrl()}/admin/subscribers`,
    body: `<p style="margin:0 0 14px;">Someone ${input.isNew ? "just subscribed" : "re-subscribed"} to deal alerts.</p>
      <div style="background:#f7f2fc;border:1px solid #e6d9f5;border-radius:14px;padding:16px;margin:0 0 8px;">
        <p style="margin:0;font-size:12px;color:#7a708f;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;">Email</p>
        <p style="margin:6px 0 0;font-size:18px;font-weight:800;color:#4c3e91;">${escapeHtml(input.email)}</p>
      </div>`,
  });
  return sendMail({ to, subject, html, text });
}

export async function sendVerificationCodeEmail(input: {
  to: string;
  name: string;
  code: string;
}) {
  const company = await getStoreCompany();
  const subject = `${input.code} is your ${company.shortName || company.name} verification code`;
  const text = `Hi ${input.name},\n\nYour verification code is ${input.code}.\nIt expires in 15 minutes.\n\nIf you did not create an account, ignore this email.\n\n— ${company.name}`;
  const html = wrapHtml({
    title: "Verify your email",
    eyebrow: company.shortName || company.name,
    companyName: company.name,
    ctaLabel: "Enter code",
    ctaHref: `${siteUrl()}/account/verify?email=${encodeURIComponent(input.to)}`,
    body: `<p style="margin:0 0 14px;">Hi ${escapeHtml(input.name)},</p>
      <p style="margin:0 0 18px;">Use this code to verify your email and activate your SmartLink account:</p>
      <div style="background:#f7f2fc;border:1px solid #e6d9f5;border-radius:14px;padding:18px;text-align:center;margin:0 0 18px;">
        <p style="margin:0;font-size:32px;letter-spacing:8px;font-weight:800;color:#5b2d8e;">${escapeHtml(input.code)}</p>
      </div>
      <p style="margin:0;color:#6b6280;">This code expires in <strong>15 minutes</strong>.</p>`,
  });
  return sendMail({ to: input.to, subject, html, text });
}

export async function sendPasswordResetEmail(input: {
  to: string;
  name: string;
  token: string;
}) {
  const company = await getStoreCompany();
  const link = `${siteUrl()}/account/reset?token=${encodeURIComponent(input.token)}`;
  const subject = `Reset your ${company.shortName || company.name} password`;
  const text = `Hi ${input.name},\n\nReset your password using this link (valid 30 minutes):\n${link}\n\nIf you did not request this, ignore this email.\n\n— ${company.name}`;
  const html = wrapHtml({
    title: "Reset your password",
    eyebrow: company.shortName || company.name,
    companyName: company.name,
    ctaLabel: "Reset password",
    ctaHref: link,
    body: `<p style="margin:0 0 14px;">Hi ${escapeHtml(input.name)},</p>
      <p style="margin:0 0 14px;">We received a request to reset your password. Use the secure button below. The link expires in <strong>30 minutes</strong>.</p>
      <p style="margin:0;font-size:12px;color:#7a708f;word-break:break-all;">Or copy this link:<br/>${escapeHtml(link)}</p>`,
  });
  return sendMail({ to: input.to, subject, html, text });
}

export async function sendOrderReceivedEmail(input: {
  to: string;
  name: string;
  orderId: string;
  total: number;
  method: string;
  paymentStatus: string;
  items: Array<{ name: string; quantity: number; unitPrice: number }>;
}) {
  const company = await getStoreCompany();
  const totalLabel = formatMoney(input.total);
  const itemsText = input.items
    .map((item) => `• ${item.name} × ${item.quantity} — ${formatMoney(item.unitPrice * item.quantity)}`)
    .join("\n");
  const subject = `Order ${input.orderId} received — ${company.shortName || company.name}`;
  const text = `Hi ${input.name},\n\nWe received your order ${input.orderId}.\nTotal: ${totalLabel}\nMethod: ${input.method}\nPayment: ${input.paymentStatus}\n\nItems:\n${itemsText}\n\nTrack updates in your account or contact ${company.phones[0]}.\n\n— ${company.name}`;
  const itemsHtml = input.items
    .map(
      (item) =>
        `<tr>
          <td style="padding:10px 0;border-bottom:1px solid #f0ebf6;">${escapeHtml(item.name)} × ${item.quantity}</td>
          <td style="padding:10px 0;border-bottom:1px solid #f0ebf6;text-align:right;font-weight:700;">${formatMoney(item.unitPrice * item.quantity)}</td>
        </tr>`,
    )
    .join("");
  const html = wrapHtml({
    title: "We received your order",
    eyebrow: `Order ${input.orderId}`,
    companyName: company.name,
    ctaLabel: "View order",
    ctaHref: `${siteUrl()}/checkout/success?order=${encodeURIComponent(input.orderId)}`,
    body: `<p style="margin:0 0 14px;">Hi ${escapeHtml(input.name)},</p>
      <p style="margin:0 0 16px;">Thanks for shopping with SmartLink. Your order is in and we will keep you updated by email.</p>
      <table width="100%" style="margin:0 0 16px;font-size:14px;border-collapse:collapse;">${itemsHtml}
        <tr>
          <td style="padding-top:14px;font-weight:700;">Total</td>
          <td style="padding-top:14px;text-align:right;font-weight:800;color:#5b2d8e;">${totalLabel}</td>
        </tr>
      </table>
      <p style="margin:0;color:#6b6280;">Delivery: <strong>${escapeHtml(input.method)}</strong><br/>Payment: <strong>${escapeHtml(input.paymentStatus)}</strong></p>`,
  });
  return sendMail({ to: input.to, subject, html, text });
}

export async function sendOrderStatusEmail(input: {
  to: string;
  name: string;
  orderId: string;
  status: string;
  total: number;
  method?: string;
  phone?: string;
}) {
  const company = await getStoreCompany();
  const { notificationCopy, fulfillmentLabel } = await import("@/lib/order-tracking");
  const copy = notificationCopy({ status: input.status, method: input.method });
  const label = fulfillmentLabel(input.status, input.method);
  const trackUrl = `${siteUrl()}/account/orders/${encodeURIComponent(input.orderId)}`;
  const publicTrack = `${siteUrl()}/track?order=${encodeURIComponent(input.orderId)}${
    input.phone ? `&phone=${encodeURIComponent(input.phone)}` : ""
  }`;
  const subject = `${copy.title} · ${input.orderId}`;
  const text = `Hi ${input.name},

${copy.body}

Order: ${input.orderId}
Status: ${label}
Total: ${formatMoney(input.total)}

Track in your account: ${trackUrl}
Or track with order number + phone: ${publicTrack}

Questions? Call ${company.phones[0]}.

— ${company.name}`;
  const html = wrapHtml({
    title: copy.title,
    eyebrow: `Order ${input.orderId}`,
    companyName: company.name,
    ctaLabel: "Track this order",
    ctaHref: trackUrl,
    body: `<p style="margin:0 0 14px;">Hi ${escapeHtml(input.name)},</p>
      <p style="margin:0 0 16px;">${escapeHtml(copy.body)}</p>
      <div style="display:inline-block;background:#f7f2fc;border:1px solid #e6d9f5;border-radius:999px;padding:10px 16px;font-weight:800;color:#5b2d8e;">
        ${escapeHtml(label)}
      </div>
      <p style="margin:18px 0 0;">Total: <strong>${formatMoney(input.total)}</strong></p>
      <p style="margin:10px 0 0;color:#6b6280;">Fulfillment: <strong>${escapeHtml(input.method === "pickup" ? "Store pickup" : "Delivery")}</strong></p>
      <p style="margin:10px 0 0;color:#6b6280;">Guest track link (order number + phone): <a href="${publicTrack}" style="color:#5b2d8e;text-decoration:none;">Open tracker</a></p>
      <p style="margin:10px 0 0;color:#6b6280;">Need help? Call ${escapeHtml(company.phones[0])}.</p>`,
  });
  return sendMail({ to: input.to, subject, html, text });
}

export async function sendPaymentConfirmedEmail(input: {
  to: string;
  name: string;
  phone?: string;
  orderId: string;
  total: number;
  subtotal?: number;
  shipping?: number;
  method?: string;
  paymentMethod?: string;
  items?: ReceiptItem[];
  paidAt?: Date | null;
}) {
  const company = await getStoreCompany();
  const receiptNumber = receiptNumberFromOrderId(input.orderId);
  const items = input.items || [];
  const subject = `Payment successful · Order ${input.orderId} · Receipt #${receiptNumber}`;
  const text = `Hi ${input.name},

Your payment was successful.

Order: ${input.orderId}
Receipt: #${receiptNumber}
Amount paid: ${formatMoney(input.total)}

Your SmartLink receipt PDF is attached to this email. Keep it for warranty and pickup/delivery.

Track order: ${siteUrl()}/account/orders/${encodeURIComponent(input.orderId)}
Guest track: ${siteUrl()}/track?order=${encodeURIComponent(input.orderId)}

— ${company.name}
${company.phones[0] || ""}`;

  const itemsHtml = items
    .map(
      (item) =>
        `<tr>
          <td style="padding:10px 0;border-bottom:1px solid #ece7f5;">
            <div style="font-weight:700;color:#1f1630;">${escapeHtml(item.name)} × ${item.quantity}</div>
            ${item.note ? `<div style="margin-top:4px;font-size:12px;color:#7a708f;">${escapeHtml(item.note)}</div>` : ""}
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #ece7f5;text-align:right;font-weight:800;color:#4c3e91;white-space:nowrap;">${formatMoney(item.unitPrice * item.quantity)}</td>
        </tr>`,
    )
    .join("");

  const html = wrapHtml({
    title: "Payment successful",
    eyebrow: `Receipt #${receiptNumber}`,
    companyName: company.name,
    ctaLabel: "Track your order",
    ctaHref: `${siteUrl()}/account/orders/${encodeURIComponent(input.orderId)}`,
    body: `<p style="margin:0 0 14px;">Hi ${escapeHtml(input.name)},</p>
      <p style="margin:0 0 16px;"><strong>Your payment was successful.</strong> Order <strong>${escapeHtml(input.orderId)}</strong> is paid. Your official SmartLink receipt is attached as a PDF (Receipt #${escapeHtml(receiptNumber)}). We will email you again as it moves through preparing, ready, and delivered.</p>
      <div style="background:#f7f2fc;border:1px solid #e6d9f5;border-radius:14px;padding:16px;margin:0 0 16px;">
        <p style="margin:0;font-size:12px;color:#7a708f;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;">Amount paid</p>
        <p style="margin:6px 0 0;font-size:26px;font-weight:800;color:#4c3e91;">${formatMoney(input.total)}</p>
        <p style="margin:8px 0 0;font-size:13px;color:#6b6280;">Order ${escapeHtml(input.orderId)} · Receipt #${escapeHtml(receiptNumber)}</p>
      </div>
      ${
        items.length
          ? `<table width="100%" style="margin:0 0 14px;font-size:14px;border-collapse:collapse;">${itemsHtml}</table>`
          : ""
      }
      <p style="margin:0 0 8px;color:#6b6280;">Please keep the attached PDF for warranty claims and pickup/delivery.</p>
      <p style="margin:0;color:#6b6280;">We will email you again as your order moves to preparing, ready, and delivered.</p>`,
  });

  let attachments: MailAttachment[] | undefined;
  try {
    const { generateReceiptPdf } = await import("@backend/lib/receipt-pdf");
    const pdf = await generateReceiptPdf({
      orderId: input.orderId,
      receiptNumber,
      date: input.paidAt || new Date(),
      customerName: input.name,
      customerPhone: input.phone || "",
      customerEmail: input.to,
      paymentMethod: input.paymentMethod || "online",
      paymentLabel: "Payment received in full",
      method: input.method || "delivery",
      servedBy: company.name,
      items,
      subtotal: input.subtotal ?? input.total,
      shipping: input.shipping ?? 0,
      total: input.total,
      company,
    });
    attachments = [
      {
        filename: `SmartLink-Receipt-${receiptNumber}.pdf`,
        content: pdf,
        contentType: "application/pdf",
      },
    ];
  } catch (error) {
    console.error("[mail] receipt pdf failed", error);
  }

  const result = await sendMail({ to: input.to, subject, html, text, attachments });
  if (!attachments) {
    console.error(
      "[mail] payment confirmed email sent without PDF attachment for order",
      input.orderId,
    );
  }
  return result;
}
