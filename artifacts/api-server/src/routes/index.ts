import { Router, type IRouter } from "express";
import healthRouter from "./health";
import listingsRouter from "./listings";
import outfitterRouter from "./outfitter";
import searchRouter from "./search";
import analyticsRouter from "./analytics";
import authRouter from "./auth";
import userRouter from "./user";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(userRouter);
router.use(listingsRouter);
router.use(outfitterRouter);
router.use(searchRouter);
router.use(analyticsRouter);

export default router;
