import Image from "next/image";
import { saveSettingsAction } from "@backend/actions/admin";
import {
  AdminCard,
  AdminPageHeader,
  Field,
  SubmitButton,
  TextArea,
} from "@/components/admin/AdminShell";
import { prisma } from "@backend/lib/db";

export default async function AdminSettingsPage() {
  const settings = await prisma.storeSetting.findUnique({ where: { id: "main" } });
  const logoUrl = settings?.logoUrl || "/smartlink-logo.png";
  const faviconUrl = settings?.faviconUrl || logoUrl;

  return (
    <div>
      <AdminPageHeader
        title="Store settings"
        subtitle="Logo, company details, homepage copy, and delivery fees — all live on the storefront."
      />

      <form action={saveSettingsAction} className="space-y-6">
        <AdminCard>
          <h2 className="font-display text-lg font-bold text-white">Brand & logo</h2>
          <p className="mt-1 text-sm text-white/45">
            Upload a logo for the header, footer, and browser tab icon.
          </p>
          <div className="mt-5 grid gap-6 md:grid-cols-[180px_1fr]">
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-white p-4">
                <Image
                  src={logoUrl}
                  alt="Current logo"
                  width={160}
                  height={120}
                  className="mx-auto h-20 w-auto object-contain"
                  unoptimized
                />
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#111d31] p-3 text-center">
                <p className="mb-2 text-[11px] uppercase tracking-wide text-white/40">Tab icon</p>
                <Image
                  src={faviconUrl}
                  alt="Favicon preview"
                  width={32}
                  height={32}
                  className="mx-auto h-8 w-8 object-contain"
                  unoptimized
                />
              </div>
            </div>
            <div className="grid gap-4">
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-white/70">Upload logo</span>
                <input
                  type="file"
                  name="logoFile"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
                  className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white file:mr-3 file:rounded-lg file:border-0 file:bg-[#2f6fed] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
              </label>
              <Field
                label="Or logo URL / path"
                name="logoUrl"
                defaultValue={logoUrl}
                placeholder="/smartlink-logo.png"
              />
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-white/70">Upload favicon</span>
                <input
                  type="file"
                  name="faviconFile"
                  accept="image/png,image/jpeg,image/webp,image/x-icon,image/vnd.microsoft.icon,.ico"
                  className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white file:mr-3 file:rounded-lg file:border-0 file:bg-[#2f6fed] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
              </label>
              <Field
                label="Or favicon URL / path"
                name="faviconUrl"
                defaultValue={faviconUrl}
                placeholder="/smartlink-logo.png"
              />
            </div>
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="font-display text-lg font-bold text-white">Company</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="Company name" name="name" required defaultValue={settings?.name} />
            <Field
              label="Short name"
              name="shortName"
              required
              defaultValue={settings?.shortName}
            />
            <Field label="Tagline" name="tagline" required defaultValue={settings?.tagline} />
            <Field
              label="Services (comma separated)"
              name="services"
              required
              defaultValue={settings?.services || "Phones, Laptops, Accessories"}
            />
            <Field label="Email" name="email" type="email" required defaultValue={settings?.email} />
            <Field label="Hours" name="hours" required defaultValue={settings?.hours} />
            <Field label="Phone 1" name="phone1" required defaultValue={settings?.phone1} />
            <Field label="Phone 2" name="phone2" required defaultValue={settings?.phone2} />
            <Field label="Location" name="location" required defaultValue={settings?.location} />
            <Field
              label="Address line"
              name="addressLine"
              required
              defaultValue={settings?.addressLine}
            />
            <Field
              label="Street address"
              name="streetAddress"
              required
              defaultValue={settings?.streetAddress}
            />
            <Field label="District" name="district" required defaultValue={settings?.district} />
            <Field label="City" name="city" required defaultValue={settings?.city} />
            <Field label="Country" name="country" required defaultValue={settings?.country} />
            <Field
              label="Postal code"
              name="postalCode"
              required
              defaultValue={settings?.postalCode}
            />
            <Field
              label="Delivery fee (RWF)"
              name="deliveryFee"
              type="number"
              required
              defaultValue={settings?.deliveryFee}
            />
            <Field
              label="Free delivery minimum (RWF)"
              name="freeDeliveryMinimum"
              type="number"
              required
              defaultValue={settings?.freeDeliveryMinimum}
            />
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="font-display text-lg font-bold text-white">Banner & footer</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field
              label="Top banner title"
              name="bannerTitle"
              required
              defaultValue={settings?.bannerTitle}
            />
            <Field
              label="Top banner hint"
              name="bannerHint"
              required
              defaultValue={settings?.bannerHint}
            />
            <div className="md:col-span-2">
              <TextArea
                label="Footer about text"
                name="footerAbout"
                required
                rows={3}
                defaultValue={settings?.footerAbout}
              />
            </div>
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="font-display text-lg font-bold text-white">Social media</h2>
          <p className="mt-1 text-sm text-white/45">
            These links show as WhatsApp and Instagram icons on the storefront footer. Leave WhatsApp
            blank to use Phone 1 automatically.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field
              label="WhatsApp link or number"
              name="whatsappUrl"
              defaultValue={settings?.whatsappUrl || ""}
              placeholder="https://wa.me/250781111371 or 0781111371"
            />
            <Field
              label="Instagram profile"
              name="instagramUrl"
              defaultValue={settings?.instagramUrl || ""}
              placeholder="https://instagram.com/smartlink or @smartlink"
            />
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="font-display text-lg font-bold text-white">Homepage hero</h2>
          <p className="mt-1 text-sm text-white/45">
            Edit landing hero copy, buttons, badge, and collage images in the dedicated Hero page.
          </p>
          <a
            href="/admin/hero"
            className="mt-4 inline-flex rounded-xl bg-[#2f6fed] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2563eb]"
          >
            Open hero controls
          </a>
        </AdminCard>

        <AdminCard>
          <h2 className="font-display text-lg font-bold text-white">SEO</h2>
          <div className="mt-4 grid gap-4">
            <Field
              label="SEO title suffix"
              name="seoTitle"
              required
              defaultValue={settings?.seoTitle}
            />
            <TextArea
              label="SEO description"
              name="seoDescription"
              required
              rows={3}
              defaultValue={settings?.seoDescription}
            />
          </div>
        </AdminCard>

        <SubmitButton>Save all settings</SubmitButton>
      </form>
    </div>
  );
}
