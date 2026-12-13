import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@backend/lib/db";
import { normalizeRwandaPhone } from "@backend/lib/phone";
import { ADMIN_COOKIE_NAME, readSessionFromToken } from "@backend/lib/session";
import {
  PAYOUT_PROVIDERS,
  checkPayoutStatus,
  confirmPayout,
  getPayoutOtpEmail,
  guessPayoutProviderId,
  initiatePayout,
  isXentriPayConfigured,
  mapPayoutStatus,
  validatePayoutAccount,
} from "@backend/lib/xentripay";

/**
 * Admin payouts over /api/* — HDEV nginx returns 403 "Access denied"
 * for Server Action POSTs to /admin/*, so this route avoids that path.
 */

function providerLabel(providerId: string) {
  return (
    PAYOUT_PROVIDERS.find((item) => item.id === providerId)?.label || providerId
  );
}

function getAdminFromRequest(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return readSessionFromToken(token);
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ ok: false as const, error: message }, { status });
}

const validateSchema = z.object({
  action: z.literal("validate"),
  phone: z.string().min(6),
  amount: z.number().int().positive(),
  providerId: z.string().optional(),
  narration: z.string().optional(),
});

const initiateSchema = z.object({
  action: z.literal("initiate"),
  phone: z.string().min(6),
  amount: z.number().int().positive(),
  providerId: z.string(),
  registeredName: z.string().min(2),
  narration: z.string().optional(),
});

const confirmSchema = z.object({
  action: z.literal("confirm"),
  payoutId: z.string().min(3),
  otpCode: z.string().min(4).max(8),
});

const refreshSchema = z.object({
  action: z.literal("refresh"),
  payoutId: z.string().min(3),
});

export async function POST(request: NextRequest) {
  try {
    const admin = getAdminFromRequest(request);
    if (!admin) {
      return jsonError("Session expired. Sign in again.", 401);
    }
    if (!isXentriPayConfigured()) {
      return jsonError(
        "XentriPay is not configured. Set XENTRIPAY_API_KEY as a runtime env var (Build time unchecked), then restart web.",
        503,
      );
    }

    const body = await request.json();
    const action = String(body?.action || "");

    if (action === "validate") {
      const parsed = validateSchema.safeParse(body);
      if (!parsed.success) return jsonError("Invalid validate payload.", 400);

      const phone = normalizeRwandaPhone(parsed.data.phone);
      const amount = parsed.data.amount;
      const providerId =
        parsed.data.providerId === "63514" || parsed.data.providerId === "63510"
          ? parsed.data.providerId
          : guessPayoutProviderId(phone.cnumber);

      const { registeredName } = await validatePayoutAccount({
        accountNumber: phone.cnumber,
        bankId: providerId,
      });
      if (!registeredName) {
        return jsonError(
          "No registered name found for this number. Check the phone and provider.",
          400,
        );
      }

      return NextResponse.json({
        ok: true as const,
        phoneDisplay: phone.cnumber,
        msisdn: phone.cnumber,
        amount,
        providerId,
        providerLabel: providerLabel(providerId),
        registeredName,
        narration: (parsed.data.narration || "").trim().slice(0, 120),
      });
    }

    if (action === "initiate") {
      const parsed = initiateSchema.safeParse(body);
      if (!parsed.success) return jsonError("Invalid initiate payload.", 400);

      const phone = normalizeRwandaPhone(parsed.data.phone);
      const registeredName = parsed.data.registeredName.trim();
      const providerId =
        parsed.data.providerId === "63514" || parsed.data.providerId === "63510"
          ? parsed.data.providerId
          : guessPayoutProviderId(phone.cnumber);

      const customerReference = `SL-PO-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)
        .toUpperCase()}`;
      const narration =
        (parsed.data.narration || "").trim().slice(0, 120) ||
        `SmartLink payout ${phone.cnumber}`;

      const payout = await initiatePayout({
        customerReference,
        telecomProviderId: providerId,
        msisdn: phone.cnumber,
        name: registeredName,
        amount: parsed.data.amount,
        narration,
      });

      const record = await prisma.payout.create({
        data: {
          customerReference: payout.customerReference || customerReference,
          internalRef: payout.internalRef,
          msisdn: phone.cnumber,
          phoneDisplay: phone.cnumber,
          registeredName: payout.validatedAccountName || registeredName,
          amount: parsed.data.amount,
          txnCharge:
            payout.txnCharge != null ? Math.round(Number(payout.txnCharge)) : null,
          currency: payout.currency || "RWF",
          providerId,
          providerLabel: payout.telecomProvider || providerLabel(providerId),
          status: String(payout.status || "OTP_PENDING").toLowerCase(),
          statusMessage:
            payout.statusMessage ||
            payout.message ||
            "OTP sent. Enter the code to release the payout.",
          narration,
          initiatedBy: admin.email,
        },
      });

      return NextResponse.json({
        ok: true as const,
        payoutId: record.id,
        internalRef: record.internalRef,
        customerReference: record.customerReference,
        registeredName: record.registeredName,
        amount: record.amount,
        txnCharge: record.txnCharge,
        phoneDisplay: record.phoneDisplay,
        providerLabel: record.providerLabel,
        status: record.status,
        statusMessage: record.statusMessage,
        otpEmailHint: getPayoutOtpEmail() || "your XentriPay account email/phone",
      });
    }

    if (action === "confirm") {
      const parsed = confirmSchema.safeParse(body);
      if (!parsed.success) return jsonError("Enter the OTP code from your email/phone.", 400);

      const email = getPayoutOtpEmail();
      if (!email) {
        return jsonError(
          "Set XENTRIPAY_PAYOUT_EMAIL to the email that receives XentriPay OTPs.",
          503,
        );
      }

      const record = await prisma.payout.findUnique({
        where: { id: parsed.data.payoutId },
      });
      if (!record?.internalRef) {
        return jsonError("Payout not found or missing reference.", 404);
      }

      const confirmed = await confirmPayout({
        internalRef: record.internalRef,
        email,
        otpCode: parsed.data.otpCode.trim(),
      });

      const updated = await prisma.payout.update({
        where: { id: record.id },
        data: {
          status: String(confirmed.status || "SUCCESS").toLowerCase(),
          statusMessage:
            confirmed.statusMessage || confirmed.message || "Payout confirmed",
          txnCharge:
            confirmed.txnCharge != null
              ? Math.round(Number(confirmed.txnCharge))
              : record.txnCharge,
          registeredName: confirmed.validatedAccountName || record.registeredName,
        },
      });

      return NextResponse.json({
        ok: true as const,
        status: updated.status,
        statusMessage: updated.statusMessage,
        amount: updated.amount,
        phoneDisplay: updated.phoneDisplay,
        registeredName: updated.registeredName,
      });
    }

    if (action === "refresh") {
      const parsed = refreshSchema.safeParse(body);
      if (!parsed.success) return jsonError("Invalid refresh payload.", 400);

      const record = await prisma.payout.findUnique({
        where: { id: parsed.data.payoutId },
      });
      if (!record) return jsonError("Payout not found.", 404);

      const remote = await checkPayoutStatus(record.customerReference);
      const remoteStatus = remote.data?.status || record.status;
      const mapped = mapPayoutStatus(remoteStatus);

      const updated = await prisma.payout.update({
        where: { id: record.id },
        data: {
          status: mapped === "pending" ? String(remoteStatus).toLowerCase() : mapped,
          statusMessage:
            remote.message || record.statusMessage || `Provider status: ${remoteStatus}`,
        },
      });

      return NextResponse.json({
        ok: true as const,
        status: updated.status,
        statusMessage: updated.statusMessage,
        amount: updated.amount,
        phoneDisplay: updated.phoneDisplay,
        registeredName: updated.registeredName,
        providerRef: remote.data?.reference_number || null,
      });
    }

    return jsonError("Unknown payout action.", 400);
  } catch (error) {
    console.error("[api/admin/payouts]", error);
    return jsonError(
      error instanceof Error ? error.message : "Payout request failed.",
      500,
    );
  }
}
