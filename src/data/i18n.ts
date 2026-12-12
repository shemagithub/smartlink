export type LocaleCode = "en" | "fr" | "rw";
export type RegionCode = "rw" | "eac" | "intl";

export type LocaleOption = {
  code: LocaleCode;
  label: string;
  nativeLabel: string;
  htmlLang: string;
};

export type RegionOption = {
  code: RegionCode;
  label: string;
  flag: string;
  shippingNote: string;
  deliveryHint: string;
};

export const locales: LocaleOption[] = [
  { code: "en", label: "English", nativeLabel: "English", htmlLang: "en" },
  { code: "fr", label: "French", nativeLabel: "Français", htmlLang: "fr" },
  { code: "rw", label: "Kinyarwanda", nativeLabel: "Ikinyarwanda", htmlLang: "rw" },
];

export const regions: RegionOption[] = [
  {
    code: "rw",
    label: "Rwanda",
    flag: "RW",
    shippingNote: "Local delivery & office pickup in Kigali",
    deliveryHint: "Same-day / next-day options in Kigali",
  },
  {
    code: "eac",
    label: "East Africa",
    flag: "EAC",
    shippingNote: "Delivery support for Kenya, Uganda & Tanzania",
    deliveryHint: "Regional courier 2–5 business days",
  },
  {
    code: "intl",
    label: "International",
    flag: "INT",
    shippingNote: "Worldwide shipping available on request",
    deliveryHint: "Customs & delivery timelines vary by country",
  },
];

type Dictionary = Record<string, string>;

const en: Dictionary = {
  home: "Home",
  shop: "Shop",
  today: "Deals",
  search: "Search",
  cart: "Cart",
  wishlist: "Wishlist",
  sale: "Sale",
  addToCart: "Add to cart",
  addedToCart: "Added to cart",
  viewCart: "View cart",
  checkout: "Checkout",
  continueShopping: "Continue shopping",
  language: "Language",
  region: "Region",
  help: "Need help?",
  callUs: "Call us",
  whatsapp: "WhatsApp",
  international: "International shopping",
  internationalHint: "Local delivery and office pickup in Kigali.",
  shippingLocal: "Local & international delivery options",
  easyReturns: "Easy support in Kigali",
  trustedStore: "Trusted electronics store",
  skipToContent: "Skip to content",
  menu: "Menu",
  closeMenu: "Close menu",
  searchPlaceholder: "Search phones, laptops, brands and more",
  allBrands: "All brands",
  sort: "Sort",
  filterByCompany: "Filter by company",
  emptyCart: "Your cart is empty",
  proceedCheckout: "Proceed to checkout",
  keepShopping: "Keep shopping",
  orderSummary: "Order summary",
  subtotal: "Subtotal",
  total: "Total",
  supportHours: "Support hours",
};

const fr: Dictionary = {
  home: "Accueil",
  shop: "Boutique",
  today: "Offres",
  search: "Rechercher",
  cart: "Panier",
  wishlist: "Favoris",
  sale: "Promo",
  addToCart: "Ajouter au panier",
  addedToCart: "Ajouté au panier",
  viewCart: "Voir le panier",
  checkout: "Paiement",
  continueShopping: "Continuer vos achats",
  language: "Langue",
  region: "Région",
  help: "Besoin d'aide ?",
  callUs: "Appelez-nous",
  whatsapp: "WhatsApp",
  international: "Achat international",
  internationalHint:
    "Choisissez votre langue et votre région pour une expérience plus claire.",
  shippingLocal: "Options de livraison locale et internationale",
  easyReturns: "Assistance facile à Kigali",
  trustedStore: "Boutique électronique de confiance",
  skipToContent: "Aller au contenu",
  menu: "Menu",
  closeMenu: "Fermer le menu",
  searchPlaceholder: "Rechercher téléphones, ordinateurs, marques...",
  allBrands: "Toutes les marques",
  sort: "Trier",
  filterByCompany: "Filtrer par marque",
  emptyCart: "Votre panier est vide",
  proceedCheckout: "Passer à la caisse",
  keepShopping: "Continuer vos achats",
  orderSummary: "Résumé de la commande",
  subtotal: "Sous-total",
  total: "Total",
  supportHours: "Heures d'assistance",
};

const rw: Dictionary = {
  home: "Ahabanza",
  shop: "Isoko",
  today: "Ibiguzi",
  search: "Shakisha",
  cart: "Agasanduku",
  wishlist: "Byifuzwa",
  sale: "Kugabanyirizwa",
  addToCart: "Shyira mu gasanduku",
  addedToCart: "Byashyizwe mu gasanduku",
  viewCart: "Reba agasanduku",
  checkout: "Kwishyura",
  continueShopping: "Komeza gugura",
  language: "Ururimi",
  region: "Akarere",
  help: "Ukeneye ubufasha?",
  callUs: "Duhamagare",
  whatsapp: "WhatsApp",
  international: "Kugura mpuzamahanga",
  internationalHint: "Hitamo ururimi n'akarere kugira ngo ugure byoroshye.",
  shippingLocal: "Kohereza mu gihugu no hanze",
  easyReturns: "Ubufasha bworoshye i Kigali",
  trustedStore: "Iduka ryizewe ry'ibikoresho",
  skipToContent: "Simbuka ku birimo",
  menu: "Menu",
  closeMenu: "Funga menu",
  searchPlaceholder: "Shakisha telefoni, ordinateri, brand...",
  allBrands: "Brand zose",
  sort: "Tunganya",
  filterByCompany: "Tandukanya hakurikijwe brand",
  emptyCart: "Agasanduku kawe ntacyo gifite",
  proceedCheckout: "Komeza kwishyura",
  keepShopping: "Komeza gugura",
  orderSummary: "Incamake y'ibyo ugura",
  subtotal: "Igiteranyo",
  total: "Igiteranyo cyose",
  supportHours: "Amasaha y'ubufasha",
};

export const dictionaries: Record<LocaleCode, Dictionary> = { en, fr, rw };

export function translate(locale: LocaleCode, key: string) {
  return dictionaries[locale][key] ?? dictionaries.en[key] ?? key;
}

export function getLocale(code: string | null | undefined): LocaleCode {
  if (code === "fr" || code === "rw" || code === "en") return code;
  return "en";
}

export function getRegion(code: string | null | undefined): RegionCode {
  if (code === "eac" || code === "intl" || code === "rw") return code;
  return "rw";
}
