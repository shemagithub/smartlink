export type CategorySlug = string;
export type BrandSlug = string;

export type SortOption = "featured" | "price-asc" | "price-desc" | "name-asc" | "brand-asc";

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  compareAt?: number;
  category: CategorySlug;
  brand: BrandSlug;
  brandName?: string;
  image: string;
  images?: string[];
  badge?: string;
  rating: number;
  reviews: number;
  likes: string;
  featured?: boolean;
  trending?: boolean;
  specs: string[];
};

export type Category = {
  slug: CategorySlug;
  name: string;
  shortName: string;
  description: string;
  icon: string;
};

export type Brand = {
  slug: BrandSlug;
  name: string;
};

export const brands: Brand[] = [
  { slug: "apple", name: "Apple" },
  { slug: "samsung", name: "Samsung" },
  { slug: "google", name: "Google" },
  { slug: "sony", name: "Sony" },
  { slug: "dell", name: "Dell" },
  { slug: "hp", name: "HP" },
  { slug: "jbl", name: "JBL" },
  { slug: "anker", name: "Anker" },
  { slug: "belkin", name: "Belkin" },
];

export const categories: Category[] = [
  {
    slug: "smartphones",
    name: "Smartphones",
    shortName: "Phones",
    description: "Flagship and mid-range phones built for speed and camera performance.",
    icon: "phone",
  },
  {
    slug: "laptops",
    name: "Laptops",
    shortName: "Laptops",
    description: "Powerful notebooks for work, creation, and everyday productivity.",
    icon: "laptop",
  },
  {
    slug: "smart-watches",
    name: "Smart Watches",
    shortName: "Watches",
    description: "Track fitness, stay connected, and elevate your everyday style.",
    icon: "watch",
  },
  {
    slug: "headphones",
    name: "Headphones & Headsets",
    shortName: "Audio",
    description: "Immersive sound with noise cancellation and all-day comfort.",
    icon: "headphones",
  },
  {
    slug: "phone-accessories",
    name: "Phone Accessories",
    shortName: "Accessories",
    description: "Cases, chargers, mounts, and essentials that keep you powered.",
    icon: "accessories",
  },
];

export const products: Product[] = [
  {
    id: "1",
    slug: "samsung-galaxy-s24",
    name: "Samsung Galaxy S24",
    description:
      "A flagship Samsung smartphone with a bright AMOLED display, pro camera system, and all-day battery.",
    price: 1260000,
    compareAt: 1400000,
    category: "smartphones",
    brand: "samsung",
    image:
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
    badge: "Best Seller",
    rating: 4.8,
    reviews: 1240,
    likes: "3.2k",
    featured: true,
    trending: true,
    specs: ["6.7\" AMOLED 120Hz", "256GB Storage", "50MP Triple Camera", "5G"],
  },
  {
    id: "2",
    slug: "apple-macbook-air-15",
    name: "Apple MacBook Air 15",
    description:
      "Ultra-light Apple laptop with a Liquid Retina display, long battery life, and smooth everyday performance.",
    price: 1820000,
    compareAt: 2100000,
    category: "laptops",
    brand: "apple",
    image:
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80",
    badge: "New",
    rating: 4.7,
    reviews: 680,
    likes: "2.4k",
    featured: true,
    trending: true,
    specs: ["15.3\" Liquid Retina", "16GB RAM", "512GB SSD", "Apple M3"],
  },
  {
    id: "3",
    slug: "apple-watch-series-9",
    name: "Apple Watch Series 9",
    description:
      "Advanced Apple health tracking, bright always-on display, and seamless iPhone pairing.",
    price: 420000,
    category: "smart-watches",
    brand: "apple",
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
    badge: "Trending",
    rating: 4.6,
    reviews: 2100,
    likes: "2.1k",
    featured: true,
    trending: true,
    specs: ["Always-On Display", "GPS + Heart Rate", "Water Resistant 50m", "18hr Battery"],
  },
  {
    id: "4",
    slug: "sony-wh-1000xm5",
    name: "Sony WH-1000XM5",
    description:
      "Sony over-ear headphones with industry-leading noise cancellation and up to 30 hours of playback.",
    price: 350000,
    compareAt: 420000,
    category: "headphones",
    brand: "sony",
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80",
    ],
    badge: "Sale",
    rating: 4.9,
    reviews: 3120,
    likes: "4.5k",
    featured: true,
    trending: true,
    specs: ["ANC", "30hr Battery", "Bluetooth 5.3", "USB-C Fast Charge"],
  },
  {
    id: "5",
    slug: "apple-airpods-pro-2",
    name: "Apple AirPods Pro 2",
    description:
      "Apple true wireless earbuds with Adaptive Audio, active noise cancellation, and MagSafe charging case.",
    price: 180000,
    category: "headphones",
    brand: "apple",
    image:
      "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80",
    rating: 4.5,
    reviews: 1890,
    likes: "2.1k",
    trending: true,
    specs: ["ANC Earbuds", "IPX4", "30hr Total Battery", "Spatial Audio"],
  },
  {
    id: "6",
    slug: "belkin-boostcharge-3in1",
    name: "Belkin BoostCharge 3-in-1",
    description:
      "Belkin wireless pad that charges iPhone, Apple Watch, and AirPods together on one sleek stand.",
    price: 70000,
    category: "phone-accessories",
    brand: "belkin",
    image:
      "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=800&q=80",
    rating: 4.4,
    reviews: 920,
    likes: "1.8k",
    trending: true,
    specs: ["15W Fast Charge", "MagSafe Compatible", "LED Indicator", "Non-slip Base"],
  },
  {
    id: "7",
    slug: "google-pixel-fold",
    name: "Google Pixel Fold",
    description:
      "Google foldable phone that opens into a tablet-sized canvas for media, notes, and multitasking.",
    price: 1540000,
    category: "smartphones",
    brand: "google",
    image:
      "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=800&q=80",
    badge: "Premium",
    rating: 4.6,
    reviews: 410,
    likes: "1.5k",
    featured: true,
    specs: ["Foldable OLED", "12GB RAM", "512GB Storage", "Dual Speakers"],
  },
  {
    id: "8",
    slug: "dell-xps-14",
    name: "Dell XPS 14",
    description:
      "Dell creator laptop with a color-accurate display, strong graphics, and thunderbolt connectivity.",
    price: 2520000,
    category: "laptops",
    brand: "dell",
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
    rating: 4.8,
    reviews: 540,
    likes: "1.9k",
    specs: ["14\" OLED", "32GB RAM", "1TB SSD", "RTX Graphics"],
  },
  {
    id: "9",
    slug: "samsung-galaxy-watch-6",
    name: "Samsung Galaxy Watch 6",
    description:
      "Samsung smartwatch built for fitness tracking, sleep insights, and Galaxy phone pairing.",
    price: 250000,
    category: "smart-watches",
    brand: "samsung",
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
    rating: 4.3,
    reviews: 760,
    likes: "1.2k",
    specs: ["GPS Tracking", "SpO2 Sensor", "40hr Battery", "Swimproof"],
  },
  {
    id: "10",
    slug: "jbl-quantum-910",
    name: "JBL Quantum 910",
    description:
      "JBL gaming headset with a clear boom mic, plush ear cushions, and wireless dual connectivity.",
    price: 225000,
    category: "headphones",
    brand: "jbl",
    image:
      "https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=800&q=80",
    rating: 4.7,
    reviews: 1340,
    likes: "2.8k",
    trending: true,
    specs: ["Noise-Isolating Mic", "USB-C + 3.5mm", "Spatial Sound", "Soft Memory Foam"],
  },
  {
    id: "11",
    slug: "apple-iphone-15-case",
    name: "Apple iPhone Clear Case",
    description:
      "Official-style clear MagSafe case with raised camera rim and reliable drop protection.",
    price: 49000,
    category: "phone-accessories",
    brand: "apple",
    image:
      "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80",
    rating: 4.5,
    reviews: 2200,
    likes: "3.1k",
    specs: ["MagSafe Ready", "Drop Tested", "Slim Profile", "Raised Edges"],
  },
  {
    id: "12",
    slug: "anker-powerbank-20k",
    name: "Anker PowerBank 20K",
    description:
      "Anker high-capacity portable charger with dual USB-C ports and fast charging output.",
    price: 98000,
    category: "phone-accessories",
    brand: "anker",
    image:
      "https://images.unsplash.com/photo-1622445275463-afa2ab738c34?auto=format&fit=crop&w=800&q=80",
    badge: "Deal",
    rating: 4.6,
    reviews: 1560,
    likes: "2.6k",
    trending: true,
    specs: ["20,000mAh", "65W Output", "Dual USB-C", "LED Display"],
  },
  {
    id: "13",
    slug: "apple-iphone-15-pro",
    name: "Apple iPhone 15 Pro",
    description:
      "Apple flagship phone with A17 Pro performance, titanium design, and pro camera system.",
    price: 1650000,
    compareAt: 1780000,
    category: "smartphones",
    brand: "apple",
    image:
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
    badge: "Hot",
    rating: 4.9,
    reviews: 980,
    likes: "4.1k",
    featured: true,
    trending: true,
    specs: ["6.1\" Super Retina", "256GB", "A17 Pro", "5G"],
  },
  {
    id: "14",
    slug: "hp-pavilion-15",
    name: "HP Pavilion 15",
    description:
      "Reliable HP laptop for school and office work with a full HD display and solid battery life.",
    price: 780000,
    category: "laptops",
    brand: "hp",
    image:
      "https://images.unsplash.com/photo-1484788984921-03950022c9ef?auto=format&fit=crop&w=800&q=80",
    rating: 4.2,
    reviews: 320,
    likes: "980",
    specs: ["15.6\" FHD", "8GB RAM", "512GB SSD", "Intel Core i5"],
  },
  {
    id: "15",
    slug: "samsung-galaxy-buds-3",
    name: "Samsung Galaxy Buds 3",
    description:
      "Samsung wireless earbuds with rich sound, ANC, and seamless Galaxy device pairing.",
    price: 160000,
    category: "headphones",
    brand: "samsung",
    image:
      "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80",
    rating: 4.4,
    reviews: 640,
    likes: "1.4k",
    trending: true,
    specs: ["ANC", "IP57", "Galaxy Pairing", "24hr Battery"],
  },
];

export function getBrand(slug: string) {
  return brands.find((brand) => brand.slug === slug);
}

export function getBrandName(slug: string, list?: Product[]) {
  const fromProduct = list?.find((product) => product.brand === slug)?.brandName;
  if (fromProduct) return fromProduct;
  return getBrand(slug)?.name ?? slug;
}

const galleryByCategory: Record<string, string[]> = {
  smartphones: [
    "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80",
  ],
  laptops: [
    "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1484788984921-03950022c9ef?auto=format&fit=crop&w=800&q=80",
  ],
  "smart-watches": [
    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
  ],
  headphones: [
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80",
  ],
  "phone-accessories": [
    "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1622445275463-afa2ab738c34?auto=format&fit=crop&w=800&q=80",
  ],
};

export function getProductGallery(product: Product) {
  const source = product.images?.length
    ? product.images
    : [product.image, ...(galleryByCategory[product.category] ?? [])];

  return Array.from(new Set(source)).slice(0, 4);
}

export function getProductBySlug(slug: string) {
  return products.find((product) => product.slug === slug);
}

export function getProductsByCategory(category: CategorySlug) {
  return products.filter((product) => product.category === category);
}

export function getProductsByBrand(brand: BrandSlug) {
  return products.filter((product) => product.brand === brand);
}

export function getCategory(slug: string) {
  return categories.find((category) => category.slug === slug);
}

export function getTrendingProducts() {
  return products.filter((product) => product.trending);
}

export function getFeaturedProducts() {
  return products.filter((product) => product.featured);
}

export function getBrandCounts(list: Product[] = products) {
  const counts = new Map<string, { slug: string; name: string; count: number }>();
  for (const product of list) {
    const existing = counts.get(product.brand);
    if (existing) {
      existing.count += 1;
      continue;
    }
    counts.set(product.brand, {
      slug: product.brand,
      name: product.brandName || getBrandName(product.brand),
      count: 1,
    });
  }
  return Array.from(counts.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export function filterAndSortProducts({
  list = products,
  brand,
  sort = "featured",
}: {
  list?: Product[];
  brand?: string | null;
  sort?: SortOption;
}) {
  let result = [...list];

  if (brand && brand !== "all") {
    result = result.filter((product) => product.brand === brand);
  }

  switch (sort) {
    case "price-asc":
      result.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      result.sort((a, b) => b.price - a.price);
      break;
    case "name-asc":
      result.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case "brand-asc":
      result.sort((a, b) => getBrandName(a.brand).localeCompare(getBrandName(b.brand)));
      break;
    default:
      result.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }

  return result;
}

export function searchProducts(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return products;

  return products.filter((product) => {
    const category = categories.find((item) => item.slug === product.category);
    const brand = getBrand(product.brand);
    return (
      product.name.toLowerCase().includes(q) ||
      product.description.toLowerCase().includes(q) ||
      product.category.includes(q) ||
      product.brand.includes(q) ||
      brand?.name.toLowerCase().includes(q) ||
      category?.name.toLowerCase().includes(q) ||
      product.specs.some((spec) => spec.toLowerCase().includes(q))
    );
  });
}

export const CURRENCY_CODE = "RWF";

export function formatPrice(price: number) {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: CURRENCY_CODE,
    maximumFractionDigits: 0,
  }).format(price);
}
