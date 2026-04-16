import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, productsTable } from "@workspace/db";
import {
  ListProductsQueryParams,
  CreateProductBody,
  GetProductParams,
  UpdateProductParams,
  UpdateProductBody,
  DeleteProductParams,
} from "@workspace/api-zod";
import { adminAuth } from "../middleware/adminAuth";

const router: IRouter = Router();

const fallbackProducts = [
  {
    id: 1,
    name: "ONYX Classic Hoodie",
    description: "هودي كلاسيكي بجودة عالية وقطن ناعم مريح",
    price: 650,
    imageUrl: "https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=600",
    category: "hoodies",
    section: "new_collection" as const,
    inStock: true,
    limitedEditionExpiry: null,
    sortOrder: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    name: "ONYX Essential Tee",
    description: "تيشيرت أساسي بتصميم بسيط وأناقة دائمة",
    price: 350,
    imageUrl: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600",
    category: "tshirts",
    section: "best_sellers" as const,
    inStock: true,
    limitedEditionExpiry: null,
    sortOrder: 2,
    createdAt: new Date().toISOString(),
  },
  {
    id: 3,
    name: "ONYX Cargo Pants",
    description: "بنطلون كارجو عملي بتفاصيل حديثة",
    price: 850,
    imageUrl: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=600",
    category: "pants",
    section: "new_collection" as const,
    inStock: true,
    limitedEditionExpiry: null,
    sortOrder: 3,
    createdAt: new Date().toISOString(),
  },
  {
    id: 4,
    name: "ONYX Black Jacket",
    description: "جاكيت أسود فاخر لكل المواسم",
    price: 1200,
    imageUrl: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600",
    category: "jackets",
    section: "limited_edition" as const,
    inStock: true,
    limitedEditionExpiry: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    sortOrder: 4,
    createdAt: new Date().toISOString(),
  },
];

router.get("/products/featured", async (_req, res): Promise<void> => {
  try {
    const [newCollection, bestSellers, limitedEdition] = await Promise.all([
      db.select().from(productsTable).where(eq(productsTable.section, "new_collection")).orderBy(productsTable.sortOrder).limit(6),
      db.select().from(productsTable).where(eq(productsTable.section, "best_sellers")).orderBy(productsTable.sortOrder).limit(6),
      db.select().from(productsTable).where(eq(productsTable.section, "limited_edition")).orderBy(productsTable.sortOrder).limit(4),
    ]);

    res.json({
      newCollection: newCollection.map(formatProduct),
      bestSellers: bestSellers.map(formatProduct),
      limitedEdition: limitedEdition.map(formatProduct),
    });
  } catch {
    res.json({
      newCollection: fallbackProducts.filter(p => p.section === "new_collection").slice(0, 6),
      bestSellers: fallbackProducts.filter(p => p.section === "best_sellers").slice(0, 6),
      limitedEdition: fallbackProducts.filter(p => p.section === "limited_edition").slice(0, 4),
    });
  }
});

router.get("/products/countdown", async (_req, res): Promise<void> => {
  const saleEndsAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
  try {
    const products = await db
      .select()
      .from(productsTable)
      .where(and(eq(productsTable.section, "limited_edition"), eq(productsTable.inStock, true)))
      .orderBy(productsTable.sortOrder)
      .limit(4);

    res.json({
      products: products.map(formatProduct),
      saleEndsAt,
    });
  } catch {
    res.json({
      products: fallbackProducts.filter(p => p.section === "limited_edition" && p.inStock).slice(0, 4),
      saleEndsAt,
    });
  }
});

router.get("/products", async (req, res): Promise<void> => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { category, section, limit = 50, offset = 0 } = parsed.data;

  const conditions = [];
  if (category) conditions.push(eq(productsTable.category, category));
  if (section && section !== "all") conditions.push(eq(productsTable.section, section));

  const query = db.select().from(productsTable);
  const whereQuery = conditions.length > 0 ? query.where(and(...conditions)) : query;

  try {
    const products = await whereQuery.orderBy(productsTable.sortOrder, productsTable.createdAt).limit(limit).offset(offset);

    const countResult = await db.select({ count: sql<number>`count(*)` }).from(productsTable);
    const total = Number(countResult[0]?.count ?? 0);

    res.json({
      products: products.map(formatProduct),
      total,
    });
  } catch {
    const filtered = fallbackProducts
      .filter(product => !category || product.category === category)
      .filter(product => !section || section === "all" || product.section === section);
    res.json({
      products: filtered.slice(offset, offset + limit),
      total: filtered.length,
    });
  }
});

router.post("/products", adminAuth, async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, description, price, imageUrl, category, section, inStock, limitedEditionExpiry, sortOrder } = parsed.data;

  const [product] = await db.insert(productsTable).values({
    name,
    description: description ?? null,
    price: String(price),
    imageUrl,
    category,
    section: section ?? "new_collection",
    inStock: inStock ?? true,
    limitedEditionExpiry: limitedEditionExpiry ? new Date(limitedEditionExpiry) : null,
    sortOrder: sortOrder ?? 0,
  }).returning();

  res.status(201).json(formatProduct(product));
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  try {
    const [product] = await db
      .select()
      .from(productsTable)
      .where(eq(productsTable.id, params.data.id));

    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    res.json(formatProduct(product));
  } catch {
    const product = fallbackProducts.find(p => p.id === params.data.id);
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    res.json(product);
  }
});

router.put("/products/:id", adminAuth, async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  const body = parsed.data;

  if (body.name !== undefined) updateData.name = body.name;
  if (body.description !== undefined) updateData.description = body.description;
  if (body.price !== undefined) updateData.price = String(body.price);
  if (body.imageUrl !== undefined) updateData.imageUrl = body.imageUrl;
  if (body.category !== undefined) updateData.category = body.category;
  if (body.section !== undefined) updateData.section = body.section;
  if (body.inStock !== undefined) updateData.inStock = body.inStock;
  if (body.sortOrder !== undefined) updateData.sortOrder = body.sortOrder;
  if (body.limitedEditionExpiry !== undefined) {
    updateData.limitedEditionExpiry = body.limitedEditionExpiry ? new Date(body.limitedEditionExpiry) : null;
  }

  const [product] = await db
    .update(productsTable)
    .set(updateData)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(formatProduct(product));
});

router.delete("/products/:id", adminAuth, async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(productsTable)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json({ success: true });
});

function formatProduct(p: typeof productsTable.$inferSelect) {
  return {
    id: p.id,
    name: p.name,
    description: p.description ?? undefined,
    price: Number(p.price),
    imageUrl: p.imageUrl,
    category: p.category,
    section: p.section as "new_collection" | "best_sellers" | "limited_edition",
    inStock: p.inStock,
    limitedEditionExpiry: p.limitedEditionExpiry ? p.limitedEditionExpiry.toISOString() : null,
    sortOrder: p.sortOrder,
    createdAt: p.createdAt.toISOString(),
  };
}

export default router;
