"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { saveProductAction } from "@backend/actions/admin";
import {
  CheckField,
  Field,
  SelectField,
  SubmitButton,
  TextArea,
} from "@/components/admin/AdminShell";

type Option = { id: string; name: string };

type ProductValues = {
  id?: string;
  name?: string;
  slug?: string;
  description?: string;
  price?: number;
  compareAt?: number | null;
  categoryId?: string;
  brandId?: string;
  image?: string;
  images?: unknown;
  badge?: string | null;
  rating?: number;
  reviews?: number;
  likes?: string;
  featured?: boolean;
  trending?: boolean;
  active?: boolean;
  specs?: unknown;
};

function asImageList(value: unknown) {
  if (!Array.isArray(value)) return [] as string[];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function lines(value: unknown) {
  return asImageList(value).join("\n");
}

function needsUnoptimized(src: string) {
  return (
    src.startsWith("/uploads/") ||
    src.startsWith("blob:") ||
    src.startsWith("http://") ||
    src.startsWith("https://")
  );
}

export function ProductForm({
  product,
  categories,
  brands,
}: {
  product?: ProductValues;
  categories: Option[];
  brands: Option[];
}) {
  const initialGallery = asImageList(product?.images);
  const [mainPreview, setMainPreview] = useState(product?.image || "");
  const [mainUrl, setMainUrl] = useState(product?.image || "");
  const [gallery, setGallery] = useState<string[]>(initialGallery);
  const [pendingGalleryFiles, setPendingGalleryFiles] = useState<File[]>([]);
  const [pendingGalleryPreviews, setPendingGalleryPreviews] = useState<string[]>([]);

  const galleryPayload = useMemo(() => gallery.join("\n"), [gallery]);

  function onMainFileChange(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    const preview = URL.createObjectURL(file);
    setMainPreview(preview);
  }

  function onGalleryFilesChange(fileList: FileList | null) {
    if (!fileList?.length) return;
    const files = Array.from(fileList);
    const previews = files.map((file) => URL.createObjectURL(file));
    setPendingGalleryFiles((current) => [...current, ...files]);
    setPendingGalleryPreviews((current) => [...current, ...previews]);
  }

  function removeGalleryUrl(url: string) {
    setGallery((current) => current.filter((item) => item !== url));
  }

  function removePendingGallery(index: number) {
    setPendingGalleryFiles((current) => current.filter((_, i) => i !== index));
    setPendingGalleryPreviews((current) => current.filter((_, i) => i !== index));
  }

  return (
    <form
      action={saveProductAction}
      className="space-y-5 rounded-2xl border border-white/8 bg-[#0f1b2e] p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)]"
    >
      {product?.id ? <input type="hidden" name="id" value={product.id} /> : null}
      <input type="hidden" name="images" value={galleryPayload} />

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Name" name="name" required defaultValue={product?.name} />
        <Field
          label="Slug"
          name="slug"
          defaultValue={product?.slug}
          placeholder="auto-from-name"
        />
      </div>

      <TextArea
        label="Description"
        name="description"
        required
        defaultValue={product?.description}
        rows={4}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Field
          label="Price (RWF)"
          name="price"
          type="number"
          required
          min={0}
          defaultValue={product?.price}
        />
        <Field
          label="Compare at"
          name="compareAt"
          type="number"
          min={0}
          defaultValue={product?.compareAt ?? ""}
        />
        <Field label="Badge" name="badge" defaultValue={product?.badge ?? ""} placeholder="Sale" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <SelectField
          label="Category"
          name="categoryId"
          required
          defaultValue={product?.categoryId}
          options={categories.map((item) => ({ value: item.id, label: item.name }))}
        />
        <SelectField
          label="Brand"
          name="brandId"
          required
          defaultValue={product?.brandId}
          options={brands.map((item) => ({ value: item.id, label: item.name }))}
        />
      </div>

      <div className="rounded-2xl border border-white/8 bg-[#111d31] p-4">
        <h3 className="font-display text-base font-bold text-white">Main product image</h3>
        <p className="mt-1 text-sm text-white/45">
          Upload a photo or paste an image URL. Upload replaces the current main image.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-[160px_1fr]">
          <div className="relative flex h-40 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5">
            {mainPreview ? (
              <Image
                src={mainPreview}
                alt="Main preview"
                fill
                className="object-contain p-2"
                unoptimized={needsUnoptimized(mainPreview)}
              />
            ) : (
              <span className="px-3 text-center text-xs text-white/35">No image selected</span>
            )}
          </div>
          <div className="space-y-3">
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-white/70">Upload image</span>
              <input
                type="file"
                name="imageFile"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                onChange={(event) => onMainFileChange(event.target.files)}
                className="w-full rounded-xl border border-white/10 bg-[#0f1b2e] px-3 py-2.5 text-sm text-white file:mr-3 file:rounded-lg file:border-0 file:bg-[#2f6fed] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-white/70">Or image URL / path</span>
              <input
                name="image"
                value={mainUrl}
                onChange={(event) => {
                  setMainUrl(event.target.value);
                  setMainPreview(event.target.value);
                }}
                placeholder="https://... or /uploads/..."
                className="w-full rounded-xl border border-white/10 bg-[#0f1b2e] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#2f6fed]/70"
              />
            </label>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/8 bg-[#111d31] p-4">
        <h3 className="font-display text-base font-bold text-white">Gallery images</h3>
        <p className="mt-1 text-sm text-white/45">
          Add extra product photos. You can upload several files at once.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          {gallery.map((url) => (
            <div
              key={url}
              className="relative h-24 w-24 overflow-hidden rounded-xl border border-white/10 bg-white/5"
            >
              <Image
                src={url}
                alt="Gallery"
                fill
                className="object-cover"
                unoptimized={needsUnoptimized(url)}
              />
              <button
                type="button"
                onClick={() => removeGalleryUrl(url)}
                className="absolute right-1 top-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white"
              >
                Remove
              </button>
            </div>
          ))}
          {pendingGalleryPreviews.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="relative h-24 w-24 overflow-hidden rounded-xl border border-[#2f6fed]/50 bg-white/5"
            >
              <Image src={url} alt="New gallery" fill className="object-cover" unoptimized />
              <button
                type="button"
                onClick={() => removePendingGallery(index)}
                className="absolute right-1 top-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white"
              >
                Remove
              </button>
              <span className="absolute bottom-1 left-1 rounded bg-[#2f6fed] px-1.5 py-0.5 text-[9px] font-bold text-white">
                New
              </span>
            </div>
          ))}
        </div>

        <label className="mt-4 block text-sm">
          <span className="mb-1.5 block font-medium text-white/70">Upload gallery images</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            multiple
            onChange={(event) => {
              onGalleryFilesChange(event.target.files);
              event.target.value = "";
            }}
            className="w-full rounded-xl border border-white/10 bg-[#0f1b2e] px-3 py-2.5 text-sm text-white file:mr-3 file:rounded-lg file:border-0 file:bg-[#2f6fed] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
          />
        </label>

        {pendingGalleryFiles.length > 0 ? (
          <PendingGalleryInputs files={pendingGalleryFiles} />
        ) : null}

        <label className="mt-3 block text-sm">
          <span className="mb-1.5 block font-medium text-white/70">
            Optional: paste extra image URLs (one per line)
          </span>
          <textarea
            onBlur={(event) => {
              const extras = event.target.value
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean);
              if (!extras.length) return;
              setGallery((current) => Array.from(new Set([...current, ...extras])));
              event.target.value = "";
            }}
            rows={3}
            placeholder="https://example.com/photo-1.jpg"
            className="w-full rounded-xl border border-white/10 bg-[#0f1b2e] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#2f6fed]/70"
          />
        </label>
      </div>

      <TextArea
        label="Specs"
        name="specs"
        defaultValue={asImageList(product?.specs).join("\n")}
        hint="One spec per line"
        rows={4}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Field
          label="Rating"
          name="rating"
          type="number"
          step="0.1"
          min={0}
          defaultValue={product?.rating ?? 4.5}
        />
        <Field
          label="Reviews"
          name="reviews"
          type="number"
          min={0}
          defaultValue={product?.reviews ?? 0}
        />
        <Field label="Likes label" name="likes" defaultValue={product?.likes ?? "0"} />
      </div>

      <div className="flex flex-wrap gap-5">
        <CheckField label="Featured" name="featured" defaultChecked={product?.featured} />
        <CheckField label="Trending" name="trending" defaultChecked={product?.trending} />
        <CheckField label="Active" name="active" defaultChecked={product?.active ?? true} />
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <SubmitButton>{product?.id ? "Save changes" : "Create product"}</SubmitButton>
        <Link
          href="/admin/products"
          className="rounded-xl border border-white/10 px-5 py-2.5 text-sm font-semibold text-white/75 hover:bg-white/5"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

function PendingGalleryInputs({ files }: { files: File[] }) {
  // Re-create a file input via DataTransfer so selected files remain submitted with the form.
  return (
    <input
      type="file"
      name="galleryFiles"
      multiple
      className="hidden"
      ref={(input) => {
        if (!input) return;
        const transfer = new DataTransfer();
        files.forEach((file) => transfer.items.add(file));
        input.files = transfer.files;
      }}
    />
  );
}
