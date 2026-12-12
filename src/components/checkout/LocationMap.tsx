import {
  googleMapsCoordsUrl,
  openStreetMapEmbedUrl,
  openStreetMapPageUrl,
} from "@/lib/maps";

export function LocationMap({
  lat,
  lng,
  label,
  className,
}: {
  lat: number;
  lng: number;
  label?: string;
  className?: string;
}) {
  const mapsUrl = googleMapsCoordsUrl(lat, lng, label);
  const osmPage = openStreetMapPageUrl(lat, lng);
  const embed = openStreetMapEmbedUrl(lat, lng);

  return (
    <div className={className}>
      <div className="overflow-hidden rounded-2xl border border-border bg-[#e8eef4]">
        <iframe
          title={label ? `Map of ${label}` : "Delivery location map"}
          src={embed}
          className="h-52 w-full border-0 sm:h-64"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span>
          Pin: {lat.toFixed(5)}, {lng.toFixed(5)}
        </span>
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-brand underline-offset-2 hover:underline"
        >
          Open in Google Maps
        </a>
        <a
          href={osmPage}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-brand underline-offset-2 hover:underline"
        >
          Open map page
        </a>
      </div>
    </div>
  );
}
