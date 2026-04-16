export interface LocalCategory {
  id: string;
  name: string;
  slug: string;
}

const DEFAULT_CATEGORIES: LocalCategory[] = [
  { id: "def-1", name: "هوديز", slug: "hoodies" },
  { id: "def-2", name: "تيشيرتات", slug: "tshirts" },
  { id: "def-3", name: "بناطيل", slug: "pants" },
  { id: "def-4", name: "جاكيتات", slug: "jackets" },
  { id: "def-5", name: "إكسسوارات", slug: "accessories" },
];

export function getLocalCategories(): LocalCategory[] {
  try {
    const stored = localStorage.getItem("onyx_local_categories");
    if (stored) return JSON.parse(stored);
    localStorage.setItem("onyx_local_categories", JSON.stringify(DEFAULT_CATEGORIES));
    return DEFAULT_CATEGORIES;
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export function addLocalCategory(name: string): LocalCategory {
  const cats = getLocalCategories();
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\u0600-\u06ff-]/g, "")
    || `cat-${Date.now()}`;
  const newCat: LocalCategory = { id: Date.now().toString(), name: name.trim(), slug };
  cats.push(newCat);
  localStorage.setItem("onyx_local_categories", JSON.stringify(cats));
  return newCat;
}

export function deleteLocalCategory(id: string) {
  const cats = getLocalCategories().filter(c => c.id !== id);
  localStorage.setItem("onyx_local_categories", JSON.stringify(cats));
}
