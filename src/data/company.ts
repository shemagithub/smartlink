export const company = {
  name: "Smart Link Technologies",
  shortName: "SmartLink",
  tagline: "Phones | Laptops | Accessories",
  services: ["Phones", "Laptops", "Accessories"] as const,
  location: "Kigali - Nyarugenge, near Makuza Plaza",
  addressLine: "RN3, Kigali, Rwanda 00000",
  streetAddress: "RN3, near Makuza Plaza",
  district: "Nyarugenge",
  city: "Kigali",
  country: "Rwanda",
  postalCode: "00000",
  phones: ["+250 781 111 371", "+250 796 340 307"] as const,
  email: "info@smartlink.rw",
  hours: "Mon–Sat 8:00 AM – 7:00 PM",
};

export const companyTelLinks = company.phones.map((phone) =>
  `tel:${phone.replace(/\s+/g, "")}`,
);
