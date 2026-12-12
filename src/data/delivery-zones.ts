/** Default Rwanda district delivery fees (RWF). Admin can override in DB. */
export type DeliveryZoneSeed = {
  district: string;
  province: string;
  fee: number;
  sortOrder: number;
};

export const RWANDA_DELIVERY_ZONES: DeliveryZoneSeed[] = [
  // Kigali City — nearest
  { district: "Nyarugenge", province: "Kigali", fee: 5000, sortOrder: 1 },
  { district: "Kicukiro", province: "Kigali", fee: 6000, sortOrder: 2 },
  { district: "Gasabo", province: "Kigali", fee: 7000, sortOrder: 3 },
  // Near Kigali
  { district: "Kamonyi", province: "South", fee: 12000, sortOrder: 10 },
  { district: "Bugesera", province: "East", fee: 14000, sortOrder: 11 },
  { district: "Rwamagana", province: "East", fee: 15000, sortOrder: 12 },
  { district: "Rulindo", province: "North", fee: 15000, sortOrder: 13 },
  { district: "Muhanga", province: "South", fee: 16000, sortOrder: 14 },
  // Further
  { district: "Kayonza", province: "East", fee: 18000, sortOrder: 20 },
  { district: "Gicumbi", province: "North", fee: 18000, sortOrder: 21 },
  { district: "Gakenke", province: "North", fee: 18000, sortOrder: 22 },
  { district: "Nyanza", province: "South", fee: 18000, sortOrder: 23 },
  { district: "Ruhango", province: "South", fee: 18000, sortOrder: 24 },
  { district: "Gisagara", province: "South", fee: 20000, sortOrder: 25 },
  { district: "Huye", province: "South", fee: 20000, sortOrder: 26 },
  { district: "Ngoma", province: "East", fee: 20000, sortOrder: 27 },
  { district: "Gatsibo", province: "East", fee: 22000, sortOrder: 28 },
  { district: "Nyagatare", province: "East", fee: 24000, sortOrder: 29 },
  { district: "Kirehe", province: "East", fee: 24000, sortOrder: 30 },
  { district: "Musanze", province: "North", fee: 22000, sortOrder: 31 },
  { district: "Burera", province: "North", fee: 24000, sortOrder: 32 },
  { district: "Nyamagabe", province: "South", fee: 22000, sortOrder: 33 },
  { district: "Nyaruguru", province: "South", fee: 24000, sortOrder: 34 },
  { district: "Karongi", province: "West", fee: 22000, sortOrder: 35 },
  { district: "Ngororero", province: "West", fee: 22000, sortOrder: 36 },
  { district: "Nyabihu", province: "West", fee: 24000, sortOrder: 37 },
  { district: "Rubavu", province: "West", fee: 26000, sortOrder: 38 },
  { district: "Rutsiro", province: "West", fee: 24000, sortOrder: 39 },
  { district: "Nyamasheke", province: "West", fee: 28000, sortOrder: 40 },
  { district: "Rusizi", province: "West", fee: 30000, sortOrder: 41 },
];

export function normalizeDistrictName(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function findZoneFee(
  zones: { district: string; fee: number }[],
  district: string,
  fallbackFee: number,
) {
  const needle = normalizeDistrictName(district);
  if (!needle) return fallbackFee;
  const match = zones.find((z) => normalizeDistrictName(z.district) === needle);
  return match ? Math.max(0, Math.round(match.fee)) : fallbackFee;
}

export function computeShippingFee(input: {
  method: "pickup" | "delivery";
  subtotal: number;
  district: string;
  zones: { district: string; fee: number }[];
  fallbackFee: number;
  freeDeliveryMinimum: number;
}) {
  if (input.method === "pickup") return 0;
  if (input.subtotal >= input.freeDeliveryMinimum) return 0;
  return findZoneFee(input.zones, input.district, input.fallbackFee);
}
