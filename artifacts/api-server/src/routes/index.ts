import { Router, type IRouter } from "express";
import healthRouter from "./health";
import listingsRouter from "./listings";
import outfitterRouter from "./outfitter";
import searchRouter from "./search";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use(listingsRouter);
router.use(outfitterRouter);
router.use(searchRouter);
router.use(analyticsRouter);

export default router;
