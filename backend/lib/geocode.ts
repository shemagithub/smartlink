import "server-only";

import {
  normalizeDistrictName,
  RWANDA_DELIVERY_ZONES,
} from "@/data/delivery-zones";

export type ReverseGeocodeResult = {
  lat: number;
  lng: number;
  displayName: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  province: string;
  neighbourhood: string;
  road: string;
  raw: Record<string, string>;
};

function matchRwandaDistrict(candidates: string[]) {
  const zones = RWANDA_DELIVERY_ZONES;
  for (const candidate of candidates) {
    const needle = normalizeDistrictName(candidate);
    if (!needle) continue;
    const hit = zones.find((z) => normalizeDistrictName(z.district) === needle);
    if (hit) return hit;
    // Nominatim sometimes returns "Gasabo District"
    const stripped = needle.replace(/\s+district$/, "").replace(/\s+province$/, "");
    const hit2 = zones.find((z) => normalizeDistrictName(z.district) === stripped);
    if (hit2) return hit2;
  }
  return null;
}

function pick(...values: Array<string | undefined | null>) {
  for (const value of values) {
    const trimmed = value?.trim();
    if (trimmed) return trimmed;
  }
  return "";
}

export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<ReverseGeocodeResult> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new Error("Invalid coordinates.");
  }
  if (lat < -3.2 || lat > -0.9 || lng < 28.7 || lng > 31.1) {
    // Soft warn: still geocode, but Rwanda bounding box is preferred for delivery.
  }

  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  url.searchParams.set("zoom", "18");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("accept-language", "en");

  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
      "User-Agent": "SmartLinkRwanda/1.0 (checkout reverse-geocode; info@smartlink.rw)",
    },
    next: { revalidate: 0 },
  });

  if (!response.ok) {
    throw new Error("Could not look up this location. Try again or enter the address manually.");
  }

  const data = (await response.json()) as {
    display_name?: string;
    address?: Record<string, string>;
  };

  const address = data.address || {};
  const districtHit = matchRwandaDistrict([
    address.county,
    address.state_district,
    address.city_district,
    address.municipality,
    address.suburb,
    address.city,
    address.town,
    address.village,
    address.state,
  ]);

  const road = pick(address.road, address.pedestrian, address.path, address.residential);
  const neighbourhood = pick(
    address.neighbourhood,
    address.suburb,
    address.quarter,
    address.hamlet,
  );
  const city = pick(
    address.city,
    address.town,
    address.municipality,
    address.village,
    districtHit?.province === "Kigali" ? "Kigali" : "",
    "Rwanda",
  );
  const state = districtHit?.district || pick(address.county, address.state_district, address.state, "Nyarugenge");
  const line1 = pick(
    [road, neighbourhood].filter(Boolean).join(", "),
    neighbourhood,
    road,
    data.display_name?.split(",")[0],
    `Near ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
  );
  const line2 = pick(
    address.house_number ? `House ${address.house_number}` : "",
    address.building,
  );

  return {
    lat,
    lng,
    displayName: data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    line1,
    line2,
    city,
    state,
    postalCode: pick(address.postcode, "00000"),
    country: pick(address.country, "Rwanda"),
    province: districtHit?.province || pick(address.state, ""),
    neighbourhood,
    road,
    raw: address,
  };
}
