const STORAGE_KEY = "onyx_local_products";

export interface LocalProduct {
  id: number;
  name: string;
  description: string;
  price: number;
  deposit?: number;
  imageUrl: string;
  category: string;
  section: "new_collection" | "best_sellers" | "limited_edition";
  inStock: boolean;
  limitedEditionExpiry: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  sizes?: string[];
  colors?: string[];
}

const DEFAULT_SIZES = ["S", "M", "L", "XL"];
const DEFAULT_COLORS = ["Black", "White", "Gray"];

export { DEFAULT_SIZES, DEFAULT_COLORS };

const DEFAULT_PRODUCTS: LocalProduct[] = [
  {
    id: 1,
    name: "ONYX Classic Hoodie",
    description: "هودي كلاسيكي بجودة عالية وقطن ناعم مريح",
    price: 650,
    deposit: 100,
    imageUrl: "https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=600",
    category: "hoodies",
    section: "new_collection",
    inStock: true,
    limitedEditionExpiry: null,
    sortOrder: 1,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Black", "Charcoal", "White"],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    name: "ONYX Essential Tee",
    description: "تيشيرت أساسي بتصميم بسيط وأناقة دائمة",
    price: 350,
    deposit: 50,
    imageUrl: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600",
    category: "tshirts",
    section: "best_sellers",
    inStock: true,
    limitedEditionExpiry: null,
    sortOrder: 2,
    sizes: ["XS", "S", "M", "L", "XL"],
    colors: ["Black", "White", "Gray"],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 3,
    name: "ONYX Cargo Pants",
    description: "بنطلون كارجو عملي بتفاصيل حديثة",
    price: 850,
    deposit: 150,
    imageUrl: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=600",
    category: "pants",
    section: "new_collection",
    inStock: true,
    limitedEditionExpiry: null,
    sortOrder: 3,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Black", "Khaki"],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 4,
    name: "ONYX Black Jacket",
    description: "جاكيت أسود فاخر لكل المواسم",
    price: 1200,
    deposit: 200,
    imageUrl: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600",
    category: "jackets",
    section: "limited_edition",
    inStock: true,
    limitedEditionExpiry: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    sortOrder: 4,
    sizes: ["M", "L", "XL"],
    colors: ["Black"],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function load(): LocalProduct[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PRODUCTS));
      return DEFAULT_PRODUCTS;
    }
    return JSON.parse(raw) as LocalProduct[];
  } catch {
    return DEFAULT_PRODUCTS;
  }
}

function save(products: LocalProduct[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

function nextId(products: LocalProduct[]): number {
  if (products.length === 0) return 1;
  return Math.max(...products.map(p => p.id)) + 1;
}

export function getAllLocalProducts(): LocalProduct[] {
  return load();
}

export function getLocalProduct(id: number): LocalProduct | undefined {
  return load().find(p => p.id === id);
}

export function createLocalProduct(
  data: Omit<LocalProduct, "id" | "createdAt" | "updatedAt" | "sortOrder">
): LocalProduct {
  const products = load();
  const product: LocalProduct = {
    ...data,
    id: nextId(products),
    sortOrder: products.length + 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  save([...products, product]);
  return product;
}

export function updateLocalProduct(
  id: number,
  data: Partial<Omit<LocalProduct, "id" | "createdAt">>
): LocalProduct {
  const products = load();
  const idx = products.findIndex(p => p.id === id);
  if (idx === -1) throw new Error("المنتج غير موجود");
  const updated: LocalProduct = {
    ...products[idx],
    ...data,
    updatedAt: new Date().toISOString(),
  };
  products[idx] = updated;
  save(products);
  return updated;
}

export function deleteLocalProduct(id: number): void {
  const products = load().filter(p => p.id !== id);
  save(products);
}

export function getLocalProductsBySection(section: string): LocalProduct[] {
  return load().filter(p => p.section === section && p.inStock);
}

export function searchLocalProducts(query: string): LocalProduct[] {
  const q = query.toLowerCase();
  return load().filter(
    p =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
  );
}
