import { createHash, randomBytes, randomInt } from "crypto";

export function generateOtpCode(length = 6) {
  const max = 10 ** length;
  const value = randomInt(0, max);
  return String(value).padStart(length, "0");
}

export function generateResetToken() {
  return randomBytes(32).toString("hex");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function minutesFromNow(minutes: number) {
  return new Date(Date.now() + minutes * 60_000);
}
