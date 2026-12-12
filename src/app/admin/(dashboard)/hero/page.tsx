import Image from "next/image";
import Link from "next/link";
import { saveHeroAction } from "@backend/actions/admin";
import {
  AdminCard,
  AdminPageHeader,
  Field,
  SubmitButton,
  TextArea,
} from "@/components/admin/AdminShell";
import { prisma } from "@backend/lib/db";

function Preview({ src, label }: { src: string; label: string }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-white/40">{label}</p>
      <div className="relative h-36 overflow-hidden rounded-xl border border-white/10 bg-white/5">
        {src ? (
          <Image
            src={src}
            alt={label}
            fill
            className="object-cover"
            unoptimized={src.startsWith("/uploads/") || src.startsWith("http")}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-white/35">
            No image
          </div>
        )}
      </div>
    </div>
  );
}

export default async function AdminHeroPage() {
  const settings = await prisma.storeSetting.findUnique({ where: { id: "main" } });

  return (
    <div>
      <AdminPageHeader
        title="Landing hero"
        subtitle="Control every text, button, badge, and collage image on the homepage hero."
        actions={
          <Link
            href="/"
            target="_blank"
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
          >
            Preview site
          </Link>
        }
      />

      <form action={saveHeroAction} className="space-y-6">
        <AdminCard>
          <h2 className="font-display text-lg font-bold text-white">Copy</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field
              label="Eyebrow"
              name="heroEyebrow"
              required
              defaultValue={settings?.heroEyebrow}
            />
            <Field
              label="Badge (New Arrivals)"
              name="heroBadge"
              required
              defaultValue={settings?.heroBadge}
            />
            <Field
              label="Title lead"
              name="heroTitleLead"
              required
              defaultValue={settings?.heroTitleLead}
            />
            <Field
              label="Title accent"
              name="heroTitleAccent"
              required
              defaultValue={settings?.heroTitleAccent}
            />
            <div className="md:col-span-2">
              <TextArea
                label="Description"
                name="heroDescription"
                required
                rows={3}
                defaultValue={settings?.heroDescription}
              />
            </div>
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="font-display text-lg font-bold text-white">Buttons & trust row</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field
              label="Primary button label"
              name="heroCtaLabel"
              required
              defaultValue={settings?.heroCtaLabel}
            />
            <Field
              label="Primary button link"
              name="heroCtaHref"
              required
              defaultValue={settings?.heroCtaHref}
            />
            <Field
              label="Secondary button label"
              name="heroSecondaryCtaLabel"
              required
              defaultValue={settings?.heroSecondaryCtaLabel}
            />
            <Field
              label="Secondary button link"
              name="heroSecondaryCtaHref"
              required
              defaultValue={settings?.heroSecondaryCtaHref}
            />
            <Field
              label="Trust labels (comma separated)"
              name="heroTrustLabels"
              required
              defaultValue={settings?.heroTrustLabels || "RW, EAC, INT"}
            />
            <Field
              label="Trust text"
              name="heroTrustText"
              required
              defaultValue={settings?.heroTrustText}
            />
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="font-display text-lg font-bold text-white">Collage images</h2>
          <p className="mt-1 text-sm text-white/45">
            Upload new photos or keep the current URL. These map to the homepage hero collage.
          </p>

          <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <Preview src={settings?.heroImage || ""} label="Main (large right)" />
            <Preview src={settings?.heroImageLeft || ""} label="Left card" />
            <Preview src={settings?.heroImageWatch || ""} label="Watch (bottom left)" />
            <Preview src={settings?.heroImageEarbuds || ""} label="Earbuds (bottom right)" />
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="space-y-3">
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-white/70">Upload main image</span>
                <input
                  type="file"
                  name="heroImageFile"
                  accept="image/*"
                  className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white file:mr-3 file:rounded-lg file:border-0 file:bg-[#2f6fed] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
              </label>
              <Field label="Or main image URL" name="heroImage" defaultValue={settings?.heroImage} />
            </div>

            <div className="space-y-3">
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-white/70">Upload left image</span>
                <input
                  type="file"
                  name="heroImageLeftFile"
                  accept="image/*"
                  className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white file:mr-3 file:rounded-lg file:border-0 file:bg-[#2f6fed] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
              </label>
              <Field
                label="Or left image URL"
                name="heroImageLeft"
                defaultValue={settings?.heroImageLeft}
              />
            </div>

            <div className="space-y-3">
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-white/70">Upload watch image</span>
                <input
                  type="file"
                  name="heroImageWatchFile"
                  accept="image/*"
                  className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white file:mr-3 file:rounded-lg file:border-0 file:bg-[#2f6fed] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
              </label>
              <Field
                label="Or watch image URL"
                name="heroImageWatch"
                defaultValue={settings?.heroImageWatch}
              />
            </div>

            <div className="space-y-3">
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-white/70">Upload earbuds image</span>
                <input
                  type="file"
                  name="heroImageEarbudsFile"
                  accept="image/*"
                  className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white file:mr-3 file:rounded-lg file:border-0 file:bg-[#2f6fed] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
              </label>
              <Field
                label="Or earbuds image URL"
                name="heroImageEarbuds"
                defaultValue={settings?.heroImageEarbuds}
              />
            </div>
          </div>
        </AdminCard>

        <SubmitButton>Save hero</SubmitButton>
      </form>
    </div>
  );
}
