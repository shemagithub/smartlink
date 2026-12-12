/**
 * Test SmartLink SMTP from .env
 *   node --env-file=.env scripts/test-smtp.mjs
 * Optional:
 *   node --env-file=.env scripts/test-smtp.mjs you@email.com
 */
import nodemailer from "nodemailer";

const host = process.env.SMTP_HOST;
const port = Number(process.env.SMTP_PORT || 465);
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;
const from = process.env.SMTP_FROM || user;
const secure = process.env.SMTP_SECURE === "true" || port === 465;
const to = process.argv[2] || user;

if (!host || !user || !pass) {
  console.error("Missing SMTP_HOST / SMTP_USER / SMTP_PASS in .env");
  process.exit(1);
}

console.log("Testing SMTP", { host, port, secure, user, from, to });

const transporter = nodemailer.createTransport({
  host,
  port,
  secure,
  auth: { user, pass },
});

try {
  await transporter.verify();
  console.log("Connection OK");
  const info = await transporter.sendMail({
    from,
    to,
    subject: "SmartLink SMTP test",
    text: "SMTP is working for SmartLink notifications.",
    html: "<p><strong>SMTP is working</strong> for SmartLink verification, password reset, and order emails.</p>",
  });
  console.log("Sent OK:", info.messageId);
} catch (error) {
  console.error("SMTP failed:", error.message);
  if (error.response) console.error(error.response);
  process.exit(1);
}
