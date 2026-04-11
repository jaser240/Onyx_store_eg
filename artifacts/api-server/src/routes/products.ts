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

router.get("/products/featured", async (_req, res): Promise<void> => {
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
});

router.get("/products/countdown", async (_req, res): Promise<void> => {
  const products = await db
    .select()
    .from(productsTable)
    .where(and(eq(productsTable.section, "limited_edition"), eq(productsTable.inStock, true)))
    .orderBy(productsTable.sortOrder)
    .limit(4);

  const saleEndsAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

  res.json({
    products: products.map(formatProduct),
    saleEndsAt,
  });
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

  const products = await whereQuery.orderBy(productsTable.sortOrder, productsTable.createdAt).limit(limit).offset(offset);

  const countResult = await db.select({ count: sql<number>`count(*)` }).from(productsTable);
  const total = Number(countResult[0]?.count ?? 0);

  res.json({
    products: products.map(formatProduct),
    total,
  });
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

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, params.data.id));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(formatProduct(product));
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
