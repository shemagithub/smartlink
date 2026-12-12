import { company } from "@/data/company";

export type DeliveryMethod = "pickup" | "delivery";

export type SavedAddress = {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  lat?: number;
  lng?: number;
  isGps?: boolean;
};

export type PickupOffice = {
  id: string;
  name: string;
  address: string;
  city: string;
  hours: string;
  phone: string;
  note: string;
};

export const pickupOffices: PickupOffice[] = [
  {
    id: "office-makuza",
    name: `${company.shortName} Nyarugenge Office`,
    address: company.streetAddress,
    city: `${company.city} - ${company.district}`,
    hours: company.hours,
    phone: company.phones[0],
    note: "Main store near Makuza Plaza. Bring a valid ID for pickup.",
  },
];

export const defaultSavedAddresses: SavedAddress[] = [
  {
    id: "home",
    label: "Home",
    fullName: "Customer Name",
    phone: company.phones[0],
    line1: "KK 15 Ave",
    line2: "House 24",
    city: "Kigali",
    state: "Kicukiro",
    postalCode: "00000",
    country: "Rwanda",
  },
  {
    id: "work",
    label: "Work",
    fullName: "Customer Name",
    phone: company.phones[1],
    line1: "KN 2 Ave",
    city: "Kigali",
    state: "Nyarugenge",
    postalCode: "00000",
    country: "Rwanda",
  },
];

export const DELIVERY_FEE = 14000;
export const FREE_DELIVERY_MINIMUM = 200000;

export function getShippingFee(method: DeliveryMethod, subtotal: number) {
  if (method === "pickup") return 0;
  if (subtotal >= FREE_DELIVERY_MINIMUM) return 0;
  return DELIVERY_FEE;
}

export function formatAddress(address: SavedAddress) {
  return [
    address.line1,
    address.line2,
    `${address.city}, ${address.state}`,
    address.country,
  ]
    .filter(Boolean)
    .join(", ");
}
