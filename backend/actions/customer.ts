"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  authenticateCustomer,
  createCustomerSession,
  destroyCustomerSession,
  getCurrentCustomer,
  issueEmailVerification,
  registerCustomer,
  requestPasswordReset,
  resetCustomerPassword,
  verifyCustomerEmail,
} from "@backend/lib/customer-auth";
import { prisma } from "@backend/lib/db";
import { saveUploadedImage } from "@backend/lib/uploads";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

function formString(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim();
}

export async function registerCustomerAction(
  _prev: { error?: string } | null,
  formData: FormData,
) {
  const name = formString(formData, "name");
  const email = formString(formData, "email");
  const phone = formString(formData, "phone");
  const password = formString(formData, "password");
  const confirm = formString(formData, "confirmPassword");
  const next = formString(formData, "next") || "/account";

  if (name.length < 2) return { error: "Enter your full name." };
  if (password !== confirm) return { error: "Passwords do not match." };
  const parsed = credentialsSchema.safeParse({ email, password });
  if (!parsed.success) {
    return { error: "Enter a valid email and a password with at least 6 characters." };
  }

  try {
    await registerCustomer({
      name,
      email: parsed.data.email,
      phone,
      password: parsed.data.password,
    });
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not create your account.",
    };
  }

  const verifyUrl = `/account/verify?email=${encodeURIComponent(parsed.data.email)}&next=${encodeURIComponent(next.startsWith("/") ? next : "/account")}`;
  redirect(verifyUrl);
}

export async function loginCustomerAction(
  _prev: { error?: string } | null,
  formData: FormData,
) {
  const email = formString(formData, "email");
  const password = formString(formData, "password");
  const next = formString(formData, "next") || "/account";

  const parsed = credentialsSchema.safeParse({ email, password });
  if (!parsed.success) return { error: "Enter a valid email and password." };

  try {
    const customer = await authenticateCustomer(parsed.data.email, parsed.data.password);
    if (!customer) return { error: "Incorrect email or password." };

    if (!customer.emailVerified) {
      await issueEmailVerification(customer.id);
      redirect(
        `/account/verify?email=${encodeURIComponent(customer.email)}&next=${encodeURIComponent(next.startsWith("/") ? next : "/account")}`,
      );
    }

    await createCustomerSession(customer);
  } catch (error) {
    console.error("[loginCustomerAction]", error);
    return {
      error: "Could not sign you in right now. Please try again.",
    };
  }

  redirect(next.startsWith("/") ? next : "/account");
}

export async function verifyEmailAction(
  _prev: { error?: string; ok?: boolean } | null,
  formData: FormData,
) {
  const email = formString(formData, "email");
  const code = formString(formData, "code");
  const next = formString(formData, "next") || "/account";

  if (!email || code.length < 4) {
    return { error: "Enter the email and 6-digit code from your inbox." };
  }

  try {
    const customer = await verifyCustomerEmail(email, code);
    await createCustomerSession(customer);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not verify that code.",
    };
  }

  redirect(next.startsWith("/") ? next : "/account");
}

export async function resendVerificationAction(
  _prev: { error?: string; ok?: boolean; message?: string } | null,
  formData: FormData,
) {
  const email = formString(formData, "email").toLowerCase();
  if (!email) return { error: "Enter your email address." };

  const customer = await prisma.customer.findUnique({ where: { email } });
  if (!customer) return { error: "No account found for that email." };
  if (customer.emailVerified) {
    return { ok: true, message: "This email is already verified. You can sign in." };
  }

  try {
    await issueEmailVerification(customer.id);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not resend the code.",
    };
  }

  return { ok: true, message: "A new verification code was sent to your email." };
}

export async function forgotPasswordAction(
  _prev: { error?: string; ok?: boolean; message?: string } | null,
  formData: FormData,
) {
  const email = formString(formData, "email");
  const parsed = z.string().email().safeParse(email);
  if (!parsed.success) return { error: "Enter a valid email address." };

  try {
    await requestPasswordReset(parsed.data);
  } catch (error) {
    console.error("[forgotPasswordAction]", error);
    return { error: "Could not send the reset email right now. Try again." };
  }

  return {
    ok: true,
    message: "If an account exists for that email, a reset link is on the way.",
  };
}

export async function resetPasswordAction(
  _prev: { error?: string } | null,
  formData: FormData,
) {
  const token = formString(formData, "token");
  const password = formString(formData, "password");
  const confirm = formString(formData, "confirmPassword");

  if (!token) return { error: "Missing reset token. Request a new link." };
  if (password.length < 6) return { error: "Password must be at least 6 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };

  try {
    const customer = await resetCustomerPassword(token, password);
    await createCustomerSession(customer);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not reset your password.",
    };
  }

  redirect("/account?reset=1");
}

export async function logoutCustomerAction() {
  await destroyCustomerSession();
  redirect("/account/login");
}

async function requireCustomerOrRedirect(next = "/account") {
  const customer = await getCurrentCustomer();
  if (!customer) {
    redirect(`/account/login?next=${encodeURIComponent(next)}`);
  }
  return customer;
}

export async function updateCustomerProfileAction(
  _prev: { error?: string; ok?: boolean } | null,
  formData: FormData,
) {
  const customer = await requireCustomerOrRedirect("/account");
  const name = formString(formData, "name");
  const phone = formString(formData, "phone");
  const avatar = await saveUploadedImage(formData.get("avatar"), "avatar");

  if (name.length < 2) return { error: "Enter your full name." };

  const updated = await prisma.customer.update({
    where: { id: customer.id },
    data: {
      name,
      phone: phone || null,
      ...(avatar ? { avatarUrl: avatar } : {}),
    },
  });

  await createCustomerSession(updated);
  revalidatePath("/account");
  revalidatePath("/checkout");
  redirect("/account?updated=1");
}

export async function saveCustomerAddressAction(
  _prev: { error?: string; ok?: boolean } | null,
  formData: FormData,
) {
  const customer = await requireCustomerOrRedirect("/account/addresses");
  const id = formString(formData, "id");
  const label = formString(formData, "label") || "Home";
  const fullName = formString(formData, "fullName");
  const phone = formString(formData, "phone");
  const line1 = formString(formData, "line1");
  const line2 = formString(formData, "line2");
  const city = formString(formData, "city") || "Kigali";
  const state = formString(formData, "state");
  const postalCode = formString(formData, "postalCode") || "00000";
  const country = formString(formData, "country") || "Rwanda";
  const isDefault = formString(formData, "isDefault") === "on";

  if (!fullName || !phone || !line1 || !state) {
    return { error: "Name, phone, street, and district/state are required." };
  }

  if (isDefault) {
    await prisma.customerAddress.updateMany({
      where: { customerId: customer.id },
      data: { isDefault: false },
    });
  }

  const data = {
    label,
    fullName,
    phone,
    line1,
    line2: line2 || null,
    city,
    state,
    postalCode,
    country,
    isDefault,
  };

  if (id) {
    const existing = await prisma.customerAddress.findFirst({
      where: { id, customerId: customer.id },
    });
    if (!existing) return { error: "Address not found." };
    await prisma.customerAddress.update({ where: { id }, data });
  } else {
    const count = await prisma.customerAddress.count({ where: { customerId: customer.id } });
    await prisma.customerAddress.create({
      data: {
        ...data,
        customerId: customer.id,
        isDefault: isDefault || count === 0,
      },
    });
  }

  revalidatePath("/account");
  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  redirect("/account/addresses?saved=1");
}

export async function deleteCustomerAddressAction(formData: FormData) {
  const customer = await requireCustomerOrRedirect("/account/addresses");
  const id = formString(formData, "id");
  if (!id) return;

  await prisma.customerAddress.deleteMany({
    where: { id, customerId: customer.id },
  });

  revalidatePath("/account");
  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  redirect("/account/addresses");
}

export async function getAccountSnapshot() {
  const customer = await getCurrentCustomer();
  if (!customer) return null;

  const email = customer.email.trim().toLowerCase();

  const [addresses, linkedOrders, emailOrders] = await Promise.all([
    prisma.customerAddress.findMany({
      where: { customerId: customer.id },
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    }),
    prisma.order.findMany({
      where: { customerId: customer.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { items: true },
    }),
    // Guest checkouts placed with the same email (before/while signed out).
    prisma.order.findMany({
      where: {
        customerId: null,
        contactEmail: email,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { items: true },
    }),
  ]);

  // Attach orphan guest orders to this account for future visits.
  if (emailOrders.length > 0) {
    await prisma.order.updateMany({
      where: {
        customerId: null,
        contactEmail: email,
      },
      data: { customerId: customer.id },
    });
  }

  const byId = new Map<string, (typeof linkedOrders)[number]>();
  for (const order of [...linkedOrders, ...emailOrders]) {
    byId.set(order.id, order);
  }
  const orders = Array.from(byId.values()).sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );

  return { customer, addresses, orders };
}
