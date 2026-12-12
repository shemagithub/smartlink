import {
  googleMapsCoordsUrl,
  googleMapsDirectionsUrl,
  googleMapsSearchUrl,
  parseCoord,
} from "@/lib/maps";

export function AdminMapActions({
  lat,
  lng,
  addressLabel,
}: {
  lat?: unknown;
  lng?: unknown;
  addressLabel?: string;
}) {
  const latitude = parseCoord(lat);
  const longitude = parseCoord(lng);

  if (latitude == null || longitude == null) {
    if (!addressLabel?.trim()) return null;
    return (
      <a
        href={googleMapsSearchUrl(addressLabel)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-xl border border-[#2f6fed]/40 bg-[#2f6fed]/10 px-3 py-2 text-sm font-semibold text-[#8eb6ff] transition hover:bg-[#2f6fed]/20"
      >
        Open address in Google Maps
      </a>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={googleMapsCoordsUrl(latitude, longitude, addressLabel)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-xl border border-[#2f6fed]/40 bg-[#2f6fed]/10 px-3 py-2 text-sm font-semibold text-[#8eb6ff] transition hover:bg-[#2f6fed]/20"
      >
        Open pin in Google Maps
      </a>
      <a
        href={googleMapsDirectionsUrl(latitude, longitude)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/10"
      >
        Directions
      </a>
      <p className="w-full text-xs text-white/40">
        Coordinates: {latitude.toFixed(5)}, {longitude.toFixed(5)}
      </p>
    </div>
  );
}
