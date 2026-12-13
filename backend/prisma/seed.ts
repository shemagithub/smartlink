import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { pickupOffices } from "../../src/data/checkout";
import { company } from "../../src/data/company";
import { RWANDA_DELIVERY_ZONES } from "../../src/data/delivery-zones";
import { installmentPhones } from "../../src/data/installments";
import { brands, categories, products } from "../../src/data/products";

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL || "admin@smartlink.rw").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "SmartLink2026!";
  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.adminUser.upsert({
    where: { email },
    update: { name: "Store Admin", passwordHash },
    create: {
      email,
      name: "Store Admin",
      passwordHash,
    },
  });

  const siteDefaults = {
    name: company.name,
    shortName: company.shortName,
    tagline: company.tagline,
    email: company.email,
    phone1: company.phones[0],
    phone2: company.phones[1],
    location: company.location,
    addressLine: company.addressLine,
    streetAddress: company.streetAddress,
    district: company.district,
    city: company.city,
    country: company.country,
    postalCode: company.postalCode,
    hours: company.hours,
    deliveryFee: 14000,
    freeDeliveryMinimum: 200000,
    logoUrl: "/smartlink-logo.png",
    faviconUrl: "/smartlink-logo.png",
    bannerTitle: "International shopping",
    bannerHint: "Same-day / next-day options in Kigali",
    footerAbout: `${company.name} — phones, laptops, and accessories in Kigali. Visit us near Makuza Plaza or shop online in RWF.`,
    whatsappUrl: `https://wa.me/${company.phones[0].replace(/\D/g, "")}`,
    instagramUrl: "",
    services: company.services.join(", "),
    seoTitle: "Phones, Laptops & Accessories",
    seoDescription: `${company.name} in ${company.location}. Shop phones, laptops, and accessories in Rwanda and East Africa.`,
    heroEyebrow: "Discover. Shop. Upgrade.",
    heroTitleLead: "Latest Tech",
    heroTitleAccent: "Gadgets",
    heroDescription: "Explore cutting-edge gadgets that upgrade your lifestyle.",
    heroCtaLabel: "Shop now",
    heroCtaHref: "/shop",
    heroSecondaryCtaLabel: "Browse Collection",
    heroSecondaryCtaHref: "/shop",
    heroBadge: "New Arrivals",
    heroTrustText: "Fast Shipping",
    heroTrustLabels: "RW, EAC, INT",
    heroImage:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
    heroImageLeft:
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=500&q=80",
    heroImageWatch:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80",
    heroImageEarbuds:
      "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=400&q=80",
  };

  // Never overwrite live admin settings/hero on re-seed.
  await prisma.storeSetting.upsert({
    where: { id: "main" },
    update: {},
    create: { id: "main", ...siteDefaults },
  });

  for (const [index, category] of categories.entries()) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        shortName: category.shortName,
        description: category.description,
        icon: category.icon,
        sortOrder: index,
      },
      create: {
        slug: category.slug,
        name: category.name,
        shortName: category.shortName,
        description: category.description,
        icon: category.icon,
        sortOrder: index,
      },
    });
  }

  for (const brand of brands) {
    await prisma.brand.upsert({
      where: { slug: brand.slug },
      update: { name: brand.name },
      create: { slug: brand.slug, name: brand.name },
    });
  }

  const categoryRows = await prisma.category.findMany();
  const brandRows = await prisma.brand.findMany();
  const categoryBySlug = Object.fromEntries(categoryRows.map((row) => [row.slug, row.id]));
  const brandBySlug = Object.fromEntries(brandRows.map((row) => [row.slug, row.id]));

  for (const product of products) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        name: product.name,
        description: product.description,
        price: product.price,
        compareAt: product.compareAt ?? null,
        categoryId: categoryBySlug[product.category],
        brandId: brandBySlug[product.brand],
        image: product.image,
        images: product.images ?? [],
        badge: product.badge ?? null,
        rating: product.rating,
        reviews: product.reviews,
        likes: product.likes,
        featured: Boolean(product.featured),
        trending: Boolean(product.trending),
        active: true,
        specs: product.specs,
      },
      create: {
        slug: product.slug,
        name: product.name,
        description: product.description,
        price: product.price,
        compareAt: product.compareAt ?? null,
        categoryId: categoryBySlug[product.category],
        brandId: brandBySlug[product.brand],
        image: product.image,
        images: product.images ?? [],
        badge: product.badge ?? null,
        rating: product.rating,
        reviews: product.reviews,
        likes: product.likes,
        featured: Boolean(product.featured),
        trending: Boolean(product.trending),
        active: true,
        specs: product.specs,
      },
    });
  }

  for (const [index, office] of pickupOffices.entries()) {
    const existing = await prisma.pickupOffice.findFirst({
      where: { name: office.name },
    });
    if (existing) {
      await prisma.pickupOffice.update({
        where: { id: existing.id },
        data: {
          address: office.address,
          city: office.city,
          hours: office.hours,
          phone: office.phone,
          note: office.note,
          active: true,
          sortOrder: index,
        },
      });
    } else {
      await prisma.pickupOffice.create({
        data: {
          name: office.name,
          address: office.address,
          city: office.city,
          hours: office.hours,
          phone: office.phone,
          note: office.note,
          active: true,
          sortOrder: index,
        },
      });
    }
  }

  for (const [index, phone] of installmentPhones.entries()) {
    await prisma.installmentPhone.upsert({
      where: { slug: phone.id },
      update: {
        name: phone.name,
        series: phone.series,
        price: phone.price,
        active: true,
        sortOrder: index,
      },
      create: {
        slug: phone.id,
        name: phone.name,
        series: phone.series,
        price: phone.price,
        active: true,
        sortOrder: index,
      },
    });
  }

  for (const zone of RWANDA_DELIVERY_ZONES) {
    await prisma.deliveryZone.upsert({
      where: { district: zone.district },
      update: {
        province: zone.province,
        sortOrder: zone.sortOrder,
        active: true,
      },
      create: {
        district: zone.district,
        province: zone.province,
        fee: zone.fee,
        sortOrder: zone.sortOrder,
        active: true,
      },
    });
  }

  console.log("Seed complete.");
  console.log(`Admin login: ${email}`);
  console.log(`Admin password: ${password}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
