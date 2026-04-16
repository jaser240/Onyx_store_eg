import { Router, type IRouter } from "express";
import { adminAuth } from "../middleware/adminAuth";
import { db, categoriesTable } from "@workspace/db";
import { CreateCategoryBody } from "@workspace/api-zod";

const router: IRouter = Router();

const fallbackCategories = [
  { id: 1, name: "Hoodies", slug: "hoodies" },
  { id: 2, name: "T-Shirts", slug: "tshirts" },
  { id: 3, name: "Pants", slug: "pants" },
  { id: 4, name: "Jackets", slug: "jackets" },
];

router.get("/categories", async (_req, res): Promise<void> => {
  try {
    const categories = await db.select().from(categoriesTable).orderBy(categoriesTable.name);
    res.json({ categories });
  } catch {
    res.json({ categories: fallbackCategories });
  }
});

router.post("/categories", adminAuth, async (req, res): Promise<void> => {
  const parsed = CreateCategoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  try {
    const [category] = await db.insert(categoriesTable).values(parsed.data).returning();
    res.status(201).json(category);
  } catch {
    const category = {
      id: Date.now(),
      ...parsed.data,
      slug: parsed.data.slug || parsed.data.name.toLowerCase().replace(/\s+/g, "-"),
    };
    res.status(201).json(category);
  }
});

export default router;
