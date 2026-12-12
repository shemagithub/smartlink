import { NextResponse } from "next/server";
import { getDeliveryZones } from "@backend/lib/delivery";
import { reverseGeocode } from "@backend/lib/geocode";
import { normalizeDistrictName } from "@/data/delivery-zones";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: "lat and lng are required." }, { status: 400 });
  }

  try {
    const [place, zones] = await Promise.all([
      reverseGeocode(lat, lng),
      getDeliveryZones(),
    ]);

    const needle = normalizeDistrictName(place.state);
    const matched =
      zones.find((zone) => normalizeDistrictName(zone.district) === needle) ||
      zones.find((zone) =>
        needle.includes(normalizeDistrictName(zone.district)),
      ) ||
      null;

    if (matched) {
      place.state = matched.district;
      place.province = matched.province;
    }

    return NextResponse.json({
      ok: true,
      place,
      matchedZone: matched
        ? {
            district: matched.district,
            province: matched.province,
            fee: matched.fee,
          }
        : null,
      supportedDistricts: zones.map((zone) => zone.district),
    });
  } catch (error) {
    console.error("[geocode/reverse]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not resolve this GPS location.",
      },
      { status: 502 },
    );
  }
}
