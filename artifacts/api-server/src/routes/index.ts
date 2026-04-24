import { Router, type IRouter } from "express";
import healthRouter from "./health";
import listingsRouter, { wipeRouter } from "./listings";
import outfitterRouter from "./outfitter";
import matchReportRouter from "./match-report";
import searchRouter from "./search";
import analyticsRouter from "./analytics";
import userRouter from "./user";
import siteRouter from "./site";
import tripsRouter from "./trips";
import leadsRouter from "./leads";

const router: IRouter = Router();

router.use(healthRouter);
router.use(userRouter);
router.use(wipeRouter);
router.use(listingsRouter);
router.use(outfitterRouter);
router.use(matchReportRouter);
router.use(searchRouter);
router.use(analyticsRouter);
router.use(siteRouter);
router.use(tripsRouter);
router.use(leadsRouter);

export default router;
