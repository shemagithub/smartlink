"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  authenticateAdmin,
  createAdminSession,
  destroyAdminSession,
  getAdminSession,
  requireAdmin,
} from "@backend/lib/auth";
import { prisma } from "@backend/lib/db";
import { normalizeRwandaPhone } from "@backend/lib/phone";
import { saveUploadedImage, saveUploadedImages } from "@backend/lib/uploads";
import {
  PAYOUT_PROVIDERS,
  checkPayoutStatus,
  guessPayoutProviderId,
  initiatePayout,
  isXentriPayConfigured,
  mapPayoutStatus,
  validatePayoutAccount,
} from "@backend/lib/xentripay";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function parseSpecs(raw: string) {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseImages(raw: string) {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function revalidateStore() {
  revalidateTag("catalog", "max");
  revalidateTag("settings", "max");
  revalidateTag("installments", "max");
  revalidateTag("delivery-zones", "max");
  revalidatePath("/", "layout");
  revalidatePath("/shop");
  revalidatePath("/installments");
  revalidatePath("/checkout");
  revalidatePath("/admin");
  revalidatePath("/admin/delivery");
}

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const user = await authenticateAdmin(email, password);
  if (!user) {
    redirect("/admin/login?error=1");
  }
  await createAdminSession(user);
  redirect("/admin");
}

export async function logoutAction() {
  await destroyAdminSession();
  redirect("/admin/login");
}

const productSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).optional(),
  description: z.string().min(10),
  price: z.coerce.number().int().positive(),
  compareAt: z.coerce.number().int().positive().optional().or(z.literal("")),
  categoryId: z.string().min(1),
  brandId: z.string().min(1),
  image: z.string().optional(),
  images: z.string().optional(),
  badge: z.string().optional(),
  rating: z.coerce.number().min(0).max(5),
  reviews: z.coerce.number().int().min(0),
  likes: z.string().default("0"),
  featured: z.coerce.boolean().optional(),
  trending: z.coerce.boolean().optional(),
  active: z.coerce.boolean().optional(),
  specs: z.string().optional(),
});

export async function saveProductAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const existing = id
    ? await prisma.product.findUnique({ where: { id }, select: { image: true, images: true } })
    : null;

  const uploadedMain = await saveUploadedImage(formData.get("imageFile"), "product");
  const uploadedGallery = await saveUploadedImages(formData.getAll("galleryFiles"), "gallery");
  const imageFromForm = String(formData.get("image") || "").trim();
  const mainImage =
    uploadedMain || imageFromForm || existing?.image || "";

  if (!mainImage) {
    throw new Error("Please upload a main image or provide an image URL.");
  }

  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") || undefined,
    description: formData.get("description"),
    price: formData.get("price"),
    compareAt: formData.get("compareAt") || "",
    categoryId: formData.get("categoryId"),
    brandId: formData.get("brandId"),
    image: mainImage,
    images: formData.get("images") || "",
    badge: formData.get("badge") || "",
    rating: formData.get("rating") || 4.5,
    reviews: formData.get("reviews") || 0,
    likes: formData.get("likes") || "0",
    featured: formData.get("featured") === "on",
    trending: formData.get("trending") === "on",
    active: formData.get("active") === "on",
    specs: formData.get("specs") || "",
  });

  if (!parsed.success) {
    throw new Error("Please check the product fields and try again.");
  }

  const data = parsed.data;
  const slug = data.slug?.trim() || slugify(data.name);
  const keptGallery = parseImages(data.images || "");
  const galleryImages = Array.from(new Set([...keptGallery, ...uploadedGallery]));

  const payload = {
    name: data.name,
    slug,
    description: data.description,
    price: data.price,
    compareAt: data.compareAt === "" || data.compareAt === undefined ? null : Number(data.compareAt),
    categoryId: data.categoryId,
    brandId: data.brandId,
    image: mainImage,
    images: galleryImages,
    badge: data.badge || null,
    rating: data.rating,
    reviews: data.reviews,
    likes: data.likes || "0",
    featured: Boolean(data.featured),
    trending: Boolean(data.trending),
    active: Boolean(data.active),
    specs: parseSpecs(data.specs || ""),
  };

  if (id) {
    await prisma.product.update({ where: { id }, data: payload });
  } else {
    await prisma.product.create({ data: payload });
  }

  revalidateStore();
  redirect("/admin/products");
}

export async function deleteProductAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return;
  await prisma.product.delete({ where: { id } });
  revalidateStore();
}

export async function saveCategoryAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  const shortName = String(formData.get("shortName") || name).trim();
  const description = String(formData.get("description") || "").trim();
  const icon = String(formData.get("icon") || "phone").trim();
  const slug = String(formData.get("slug") || slugify(name)).trim();
  const sortOrder = Number(formData.get("sortOrder") || 0);

  if (!name || !slug || !description) {
    throw new Error("Name, slug, and description are required.");
  }

  if (id) {
    await prisma.category.update({
      where: { id },
      data: { name, shortName, description, icon, slug, sortOrder },
    });
  } else {
    await prisma.category.create({
      data: { name, shortName, description, icon, slug, sortOrder },
    });
  }

  revalidateStore();
  redirect("/admin/categories");
}

export async function deleteCategoryAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return;
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) {
    throw new Error("Cannot delete a category that still has products.");
  }
  await prisma.category.delete({ where: { id } });
  revalidateStore();
}

export async function saveBrandAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  const slug = String(formData.get("slug") || slugify(name)).trim();
  if (!name || !slug) throw new Error("Name is required.");

  if (id) {
    await prisma.brand.update({ where: { id }, data: { name, slug } });
  } else {
    await prisma.brand.create({ data: { name, slug } });
  }
  revalidateStore();
  redirect("/admin/brands");
}

export async function deleteBrandAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return;
  const count = await prisma.product.count({ where: { brandId: id } });
  if (count > 0) {
    throw new Error("Cannot delete a brand that still has products.");
  }
  await prisma.brand.delete({ where: { id } });
  revalidateStore();
}

export async function updateOrderStatusAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "pending");
  const previous = await prisma.order.findUnique({ where: { id } });
  if (!previous) return;

  const order = await prisma.order.update({ where: { id }, data: { status } });
  const statusChanged = previous.status !== order.status;

  if (statusChanged && order.contactEmail) {
    try {
      const { sendOrderStatusEmail } = await import("@backend/lib/mail");
      await sendOrderStatusEmail({
        to: order.contactEmail,
        name: order.contactName,
        orderId: order.id,
        status: order.status,
        total: order.total,
        method: order.method,
        phone: order.contactPhone,
      });
    } catch (error) {
      console.error("[updateOrderStatusAction] email failed", error);
    }
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/account/orders");
  revalidatePath(`/account/orders/${id}`);
  revalidatePath("/track");
}

export async function savePickupOfficeAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const data = {
    name: String(formData.get("name") || "").trim(),
    address: String(formData.get("address") || "").trim(),
    city: String(formData.get("city") || "").trim(),
    hours: String(formData.get("hours") || "").trim(),
    phone: String(formData.get("phone") || "").trim(),
    note: String(formData.get("note") || "").trim(),
    active: formData.get("active") === "on",
    sortOrder: Number(formData.get("sortOrder") || 0),
  };

  if (!data.name || !data.address || !data.phone) {
    throw new Error("Name, address, and phone are required.");
  }

  if (id) {
    await prisma.pickupOffice.update({ where: { id }, data });
  } else {
    await prisma.pickupOffice.create({ data });
  }
  revalidateStore();
  redirect("/admin/pickup");
}

export async function deletePickupOfficeAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return;
  await prisma.pickupOffice.delete({ where: { id } });
  revalidateStore();
}

export async function saveSettingsAction(formData: FormData) {
  await requireAdmin();

  const existing = await prisma.storeSetting.findUnique({ where: { id: "main" } });
  const uploadedLogo = await saveUploadedImage(formData.get("logoFile"), "logo");
  const uploadedFavicon = await saveUploadedImage(formData.get("faviconFile"), "favicon");

  const logoUrl =
    uploadedLogo ||
    String(formData.get("logoUrl") || "").trim() ||
    existing?.logoUrl ||
    "/smartlink-logo.png";
  const faviconUrl =
    uploadedFavicon ||
    String(formData.get("faviconUrl") || "").trim() ||
    existing?.faviconUrl ||
    logoUrl;

  const payload = {
    name: String(formData.get("name") || ""),
    shortName: String(formData.get("shortName") || ""),
    tagline: String(formData.get("tagline") || ""),
    email: String(formData.get("email") || ""),
    phone1: String(formData.get("phone1") || ""),
    phone2: String(formData.get("phone2") || ""),
    location: String(formData.get("location") || ""),
    addressLine: String(formData.get("addressLine") || ""),
    streetAddress: String(formData.get("streetAddress") || ""),
    district: String(formData.get("district") || ""),
    city: String(formData.get("city") || ""),
    country: String(formData.get("country") || ""),
    postalCode: String(formData.get("postalCode") || ""),
    hours: String(formData.get("hours") || ""),
    deliveryFee: Number(formData.get("deliveryFee") || 14000),
    freeDeliveryMinimum: Number(formData.get("freeDeliveryMinimum") || 200000),
    logoUrl,
    faviconUrl,
    bannerTitle: String(formData.get("bannerTitle") || ""),
    bannerHint: String(formData.get("bannerHint") || ""),
    footerAbout: String(formData.get("footerAbout") || ""),
    whatsappUrl: String(formData.get("whatsappUrl") || "").trim(),
    instagramUrl: String(formData.get("instagramUrl") || "").trim(),
    services: String(formData.get("services") || ""),
    seoTitle: String(formData.get("seoTitle") || ""),
    seoDescription: String(formData.get("seoDescription") || ""),
  };

  await prisma.storeSetting.upsert({
    where: { id: "main" },
    update: payload,
    create: { id: "main", ...payload },
  });
  revalidateStore();
  redirect("/admin/settings");
}

export async function saveDeliveryZonesAction(formData: FormData) {
  await requireAdmin();
  const { ensureDeliveryZonesSeeded } = await import("@backend/lib/delivery");
  await ensureDeliveryZonesSeeded();

  const zones = await prisma.deliveryZone.findMany({
    select: { id: true, district: true },
  });

  for (const zone of zones) {
    const raw = formData.get(`fee_${zone.id}`);
    if (raw == null) continue;
    const fee = Math.max(0, Math.round(Number(raw)));
    if (!Number.isFinite(fee)) continue;
    const activeRaw = formData.get(`active_${zone.id}`);
    const active = activeRaw === "on" || activeRaw === "true" || activeRaw === "1";
    await prisma.deliveryZone.update({
      where: { id: zone.id },
      data: { fee, active },
    });
  }

  revalidateStore();
  redirect("/admin/delivery?saved=1");
}

export async function seedDeliveryZonesAction() {
  await requireAdmin();
  const { ensureDeliveryZonesSeeded } = await import("@backend/lib/delivery");
  await ensureDeliveryZonesSeeded();
  revalidateStore();
  redirect("/admin/delivery?seeded=1");
}

export async function saveHeroAction(formData: FormData) {
  await requireAdmin();
  const existing = await prisma.storeSetting.findUnique({ where: { id: "main" } });

  const heroImage =
    (await saveUploadedImage(formData.get("heroImageFile"), "hero-main")) ||
    String(formData.get("heroImage") || "").trim() ||
    existing?.heroImage ||
    "";
  const heroImageLeft =
    (await saveUploadedImage(formData.get("heroImageLeftFile"), "hero-left")) ||
    String(formData.get("heroImageLeft") || "").trim() ||
    existing?.heroImageLeft ||
    "";
  const heroImageWatch =
    (await saveUploadedImage(formData.get("heroImageWatchFile"), "hero-watch")) ||
    String(formData.get("heroImageWatch") || "").trim() ||
    existing?.heroImageWatch ||
    "";
  const heroImageEarbuds =
    (await saveUploadedImage(formData.get("heroImageEarbudsFile"), "hero-earbuds")) ||
    String(formData.get("heroImageEarbuds") || "").trim() ||
    existing?.heroImageEarbuds ||
    "";

  const heroPayload = {
    heroEyebrow: String(formData.get("heroEyebrow") || ""),
    heroTitleLead: String(formData.get("heroTitleLead") || ""),
    heroTitleAccent: String(formData.get("heroTitleAccent") || ""),
    heroDescription: String(formData.get("heroDescription") || ""),
    heroCtaLabel: String(formData.get("heroCtaLabel") || ""),
    heroCtaHref: String(formData.get("heroCtaHref") || ""),
    heroSecondaryCtaLabel: String(formData.get("heroSecondaryCtaLabel") || ""),
    heroSecondaryCtaHref: String(formData.get("heroSecondaryCtaHref") || ""),
    heroBadge: String(formData.get("heroBadge") || ""),
    heroTrustText: String(formData.get("heroTrustText") || ""),
    heroTrustLabels: String(formData.get("heroTrustLabels") || ""),
    heroImage,
    heroImageLeft,
    heroImageWatch,
    heroImageEarbuds,
  };

  if (!existing) {
    throw new Error("Store settings are missing. Open Settings and save once first.");
  }

  await prisma.storeSetting.update({
    where: { id: "main" },
    data: heroPayload,
  });

  revalidateStore();
  redirect("/admin/hero");
}

export async function deleteSubscriberAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return;
  await prisma.subscriber.delete({ where: { id } });
  revalidatePath("/admin/subscribers");
}

export async function saveInstallmentPhoneAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  const slug = String(formData.get("slug") || slugify(name)).trim();
  const series = Number(formData.get("series") || 0);
  const price = Number(formData.get("price") || 0);
  const sortOrder = Number(formData.get("sortOrder") || 0);
  const active = formData.get("active") === "on";

  if (!name || !slug || !Number.isFinite(series) || series <= 0) {
    throw new Error("Name and series are required.");
  }
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("Price must be a positive RWF amount.");
  }

  const data = { slug, name, series, price, sortOrder, active };

  if (id) {
    await prisma.installmentPhone.update({ where: { id }, data });
  } else {
    await prisma.installmentPhone.create({ data });
  }

  revalidateStore();
  redirect("/admin/installments");
}

export async function deleteInstallmentPhoneAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return;
  await prisma.installmentPhone.delete({ where: { id } });
  revalidateStore();
}

function payoutProviderLabel(providerId: string) {
  return (
    PAYOUT_PROVIDERS.find((item) => item.id === providerId)?.label || providerId
  );
}

export async function validatePayoutRecipientAction(input: {
  phone: string;
  amount: number;
  providerId: string;
  narration?: string;
}) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return { ok: false as const, error: "Session expired. Sign in again." };
    }
    if (!isXentriPayConfigured()) {
      return { ok: false as const, error: "XentriPay is not configured." };
    }

    const phone = normalizeRwandaPhone(input.phone);
    const amount = Math.round(Number(input.amount));
    if (!Number.isInteger(amount) || amount < 1) {
      return { ok: false as const, error: "Enter a valid amount in RWF." };
    }

    const providerId =
      input.providerId === "63514" || input.providerId === "63510"
        ? input.providerId
        : guessPayoutProviderId(phone.msisdn);

    // PDF §4.1 — MoMo accountNumber is local 07XXXXXXXX.
    const { registeredName } = await validatePayoutAccount({
      accountNumber: phone.cnumber,
      bankId: providerId,
    });

    if (!registeredName) {
      return {
        ok: false as const,
        error: "No registered name found for this number. Check the phone and provider.",
      };
    }

    return {
      ok: true as const,
      phoneDisplay: phone.cnumber,
      msisdn: phone.cnumber,
      amount,
      providerId,
      providerLabel: payoutProviderLabel(providerId),
      registeredName,
      narration: (input.narration || "").trim().slice(0, 120),
    };
  } catch (error) {
    console.error("[validatePayoutRecipientAction]", error);
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Name validation failed.",
    };
  }
}

export async function initiatePayoutAction(input: {
  phone: string;
  amount: number;
  providerId: string;
  registeredName: string;
  narration?: string;
}) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return { ok: false as const, error: "Session expired. Sign in again." };
    }
    if (!isXentriPayConfigured()) {
      return { ok: false as const, error: "XentriPay is not configured." };
    }

    const phone = normalizeRwandaPhone(input.phone);
    const amount = Math.round(Number(input.amount));
    const registeredName = String(input.registeredName || "").trim();
    if (!registeredName) {
      return { ok: false as const, error: "Validate the registered name before paying out." };
    }
    if (!Number.isInteger(amount) || amount < 1) {
      return { ok: false as const, error: "Enter a valid amount in RWF." };
    }

    const providerId =
      input.providerId === "63514" || input.providerId === "63510"
        ? input.providerId
        : guessPayoutProviderId(phone.msisdn);

    const customerReference = `SL-PO-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const narration =
      (input.narration || "").trim().slice(0, 120) ||
      `SmartLink payout ${phone.cnumber}`;

    // PDF §4.2 — msisdn for MoMo is local 07XXXXXXXX.
    const payout = await initiatePayout({
      customerReference,
      telecomProviderId: providerId,
      msisdn: phone.cnumber,
      name: registeredName,
      amount,
      narration,
    });

    const record = await prisma.payout.create({
      data: {
        customerReference,
        internalRef: payout.internalRef,
        msisdn: phone.cnumber,
        phoneDisplay: phone.cnumber,
        registeredName: payout.validatedAccountName || registeredName,
        amount,
        txnCharge: payout.txnCharge != null ? Math.round(Number(payout.txnCharge)) : null,
        currency: payout.currency || "RWF",
        providerId,
        providerLabel: payout.telecomProvider || payoutProviderLabel(providerId),
        status: String(payout.status || "PENDING").toLowerCase(),
        statusMessage:
          payout.statusMessage ||
          payout.message ||
          "Payout accepted. Waiting for provider confirmation.",
        narration,
        initiatedBy: admin.email,
      },
    });

    revalidatePath("/admin/payouts");

    return {
      ok: true as const,
      payoutId: record.id,
      internalRef: payout.internalRef,
      customerReference,
      registeredName: record.registeredName || registeredName,
      amount,
      txnCharge: record.txnCharge,
      phoneDisplay: phone.cnumber,
      providerLabel: record.providerLabel || payoutProviderLabel(providerId),
      status: record.status,
      statusMessage: record.statusMessage,
    };
  } catch (error) {
    console.error("[initiatePayoutAction]", error);
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Could not initiate payout.",
    };
  }
}

export async function refreshPayoutStatusAction(input: { payoutId: string }) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return { ok: false as const, error: "Session expired. Sign in again." };
    }
    if (!isXentriPayConfigured()) {
      return { ok: false as const, error: "XentriPay is not configured." };
    }

    const record = await prisma.payout.findUnique({
      where: { id: String(input.payoutId || "") },
    });
    if (!record) {
      return { ok: false as const, error: "Payout not found." };
    }

    const remote = await checkPayoutStatus(record.customerReference);
    const remoteStatus = remote.data?.status || "PENDING";
    const mapped = mapPayoutStatus(remoteStatus);

    const updated = await prisma.payout.update({
      where: { id: record.id },
      data: {
        status: mapped,
        statusMessage:
          remote.message ||
          record.statusMessage ||
          `Provider status: ${remoteStatus}`,
      },
    });

    revalidatePath("/admin/payouts");

    return {
      ok: true as const,
      status: updated.status,
      statusMessage: updated.statusMessage,
      amount: updated.amount,
      phoneDisplay: updated.phoneDisplay,
      registeredName: updated.registeredName,
      providerRef: remote.data?.reference_number || null,
    };
  } catch (error) {
    console.error("[refreshPayoutStatusAction]", error);
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Could not refresh payout status.",
    };
  }
}
