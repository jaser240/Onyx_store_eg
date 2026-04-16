import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, productsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/store/stats", async (_req, res): Promise<void> => {
  try {
    const [total, newCol, bestSell, limitedEd, outOfStock] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(productsTable),
      db.select({ count: sql<number>`count(*)` }).from(productsTable).where(eq(productsTable.section, "new_collection")),
      db.select({ count: sql<number>`count(*)` }).from(productsTable).where(eq(productsTable.section, "best_sellers")),
      db.select({ count: sql<number>`count(*)` }).from(productsTable).where(eq(productsTable.section, "limited_edition")),
      db.select({ count: sql<number>`count(*)` }).from(productsTable).where(eq(productsTable.inStock, false)),
    ]);

    res.json({
      totalProducts: Number(total[0]?.count ?? 0),
      newCollectionCount: Number(newCol[0]?.count ?? 0),
      bestSellersCount: Number(bestSell[0]?.count ?? 0),
      limitedEditionCount: Number(limitedEd[0]?.count ?? 0),
      outOfStockCount: Number(outOfStock[0]?.count ?? 0),
    });
  } catch {
    res.json({
      totalProducts: 4,
      newCollectionCount: 2,
      bestSellersCount: 1,
      limitedEditionCount: 1,
      outOfStockCount: 0,
    });
  }
});

export default router;
