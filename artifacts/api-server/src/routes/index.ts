import { Router, type IRouter } from "express";
import healthRouter from "./health";
import profileRouter from "./profile";
import cvsRouter from "./cvs";
import answersRouter from "./answers";
import matchesRouter from "./matches";
import applicationsRouter from "./applications";
import overviewRouter from "./overview";
import outreachRouter from "./outreach";
import { requireUser } from "../middlewares/requireUser";

const router: IRouter = Router();

router.use(healthRouter);

router.use(requireUser);
router.use(profileRouter);
router.use(cvsRouter);
router.use(answersRouter);
router.use(matchesRouter);
router.use(applicationsRouter);
router.use(overviewRouter);
router.use(outreachRouter);

export default router;
