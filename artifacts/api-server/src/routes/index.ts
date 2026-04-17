import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import categoriesRouter from "./categories";
import uploadsRouter from "./uploads";
import statsRouter from "./stats";
import aiRouter from "./ai/index";

const router: IRouter = Router();

router.use(healthRouter);
router.use(productsRouter);
router.use(categoriesRouter);
router.use(uploadsRouter);
router.use(statsRouter);
router.use(aiRouter);

export default router;
