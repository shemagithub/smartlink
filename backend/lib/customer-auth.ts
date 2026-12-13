import { cookies } from "next/headers";
import { prisma } from "@backend/lib/db";
import { hashPassword, verifyPassword } from "@backend/lib/auth";
import {
  generateOtpCode,
  generateResetToken,
  hashToken,
  minutesFromNow,
} from "@backend/lib/email-security";
import {
  sendPasswordResetEmail,
  sendVerificationCodeEmail,
} from "@backend/lib/mail";
import {
  CUSTOMER_COOKIE_NAME,
  createCustomerSessionPayload,
  customerCookieOptions,
  encodeCustomerSession,
  readCustomerSessionFromToken,
  shouldRefreshCustomerSession,
  touchCustomerSession,
  type CustomerSessionPayload,
} from "@backend/lib/customer-session";

export type PublicCustomer = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  createdAt: Date;
};

export function toPublicCustomer(customer: {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
  emailVerified?: boolean;
  createdAt: Date;
}): PublicCustomer {
  return {
    id: customer.id,
    email: customer.email,
    name: customer.name,
    phone: customer.phone,
    avatarUrl: customer.avatarUrl,
    emailVerified: Boolean(customer.emailVerified),
    createdAt: customer.createdAt,
  };
}

export async function createCustomerSession(user: {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
}) {
  const token = encodeCustomerSession(createCustomerSessionPayload(user));
  const cookieStore = await cookies();
  cookieStore.set(CUSTOMER_COOKIE_NAME, token, customerCookieOptions());
}

export async function destroyCustomerSession() {
  const cookieStore = await cookies();
  cookieStore.delete(CUSTOMER_COOKIE_NAME);
}

export async function getCustomerSession(): Promise<CustomerSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;
  const session = readCustomerSessionFromToken(token);
  if (!session) return null;

  if (shouldRefreshCustomerSession(session)) {
    const next = touchCustomerSession(session);
    if (!next) {
      cookieStore.delete(CUSTOMER_COOKIE_NAME);
      return null;
    }
    try {
      cookieStore.set(
        CUSTOMER_COOKIE_NAME,
        encodeCustomerSession(next),
        customerCookieOptions(),
      );
    } catch {
      // Read-only cookie contexts still allow this request.
    }
    return next;
  }

  return session;
}

export async function getCurrentCustomer() {
  const session = await getCustomerSession();
  if (!session) return null;
  const customer = await prisma.customer.findUnique({ where: { id: session.sub } });
  if (!customer) return null;
  return toPublicCustomer(customer);
}

export async function requireCustomer() {
  const customer = await getCurrentCustomer();
  if (!customer) {
    throw new Error("UNAUTHORIZED");
  }
  return customer;
}

export async function authenticateCustomer(email: string, password: string) {
  const customer = await prisma.customer.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  if (!customer) return null;
  const valid = await verifyPassword(password, customer.passwordHash);
  if (!valid) return null;
  return customer;
}

export async function issueEmailVerification(customerId: string) {
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new Error("Account not found.");
  if (customer.emailVerified) return { alreadyVerified: true as const };

  const code = generateOtpCode(6);
  await prisma.customer.update({
    where: { id: customer.id },
    data: {
      emailVerifyCode: hashToken(code),
      emailVerifyExpires: minutesFromNow(15),
    },
  });

  await sendVerificationCodeEmail({
    to: customer.email,
    name: customer.name,
    code,
  });

  return { alreadyVerified: false as const, email: customer.email };
}

export async function registerCustomer(input: {
  name: string;
  email: string;
  phone?: string;
  password: string;
}) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.customer.findUnique({ where: { email } });
  if (existing) {
    throw new Error("An account with this email already exists.");
  }

  const passwordHash = await hashPassword(input.password);
  const code = generateOtpCode(6);
  const customer = await prisma.customer.create({
    data: {
      name: input.name.trim(),
      email,
      phone: input.phone?.trim() || null,
      passwordHash,
      emailVerified: false,
      emailVerifyCode: hashToken(code),
      emailVerifyExpires: minutesFromNow(15),
    },
  });

  await sendVerificationCodeEmail({
    to: customer.email,
    name: customer.name,
    code,
  });

  return customer;
}

export async function verifyCustomerEmail(email: string, code: string) {
  const normalized = email.trim().toLowerCase();
  const customer = await prisma.customer.findUnique({ where: { email: normalized } });
  if (!customer) throw new Error("No account found for that email.");
  if (customer.emailVerified) return customer;

  if (
    !customer.emailVerifyCode ||
    !customer.emailVerifyExpires ||
    customer.emailVerifyExpires.getTime() < Date.now()
  ) {
    throw new Error("That code has expired. Request a new one.");
  }

  if (customer.emailVerifyCode !== hashToken(code.trim())) {
    throw new Error("Incorrect verification code.");
  }

  return prisma.customer.update({
    where: { id: customer.id },
    data: {
      emailVerified: true,
      emailVerifyCode: null,
      emailVerifyExpires: null,
    },
  });
}

export async function requestPasswordReset(email: string) {
  const normalized = email.trim().toLowerCase();
  const customer = await prisma.customer.findUnique({ where: { email: normalized } });
  // Always succeed outwardly to avoid email enumeration.
  if (!customer) return { sent: true as const };

  const token = generateResetToken();
  await prisma.customer.update({
    where: { id: customer.id },
    data: {
      resetTokenHash: hashToken(token),
      resetTokenExpires: minutesFromNow(30),
    },
  });

  await sendPasswordResetEmail({
    to: customer.email,
    name: customer.name,
    token,
  });

  return { sent: true as const };
}

export async function resetCustomerPassword(token: string, password: string) {
  const tokenHash = hashToken(token.trim());
  const customer = await prisma.customer.findFirst({
    where: {
      resetTokenHash: tokenHash,
      resetTokenExpires: { gt: new Date() },
    },
  });

  if (!customer) {
    throw new Error("This reset link is invalid or has expired.");
  }

  const passwordHash = await hashPassword(password);
  return prisma.customer.update({
    where: { id: customer.id },
    data: {
      passwordHash,
      resetTokenHash: null,
      resetTokenExpires: null,
      emailVerified: true,
      emailVerifyCode: null,
      emailVerifyExpires: null,
    },
  });
}
