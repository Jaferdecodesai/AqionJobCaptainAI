import { Router, type IRouter } from "express";
import healthRouter from "./health";
import profileRouter from "./profile";
import cvsRouter from "./cvs";
import answersRouter from "./answers";
import matchesRouter from "./matches";
import applicationsRouter from "./applications";
import overviewRouter from "./overview";
import outreachRouter from "./outreach";
import emailsRouter from "./emails";
import accountRouter from "./account";
import historyRouter from "./history";
import { mailboxPublicRouter, mailboxRouter } from "./mailboxes";
import { requireUser } from "../middlewares/requireUser";
import { aiLimiter } from "../middlewares/rateLimits";

const router: IRouter = Router();

router.use(healthRouter);
router.use(mailboxPublicRouter);

router.use(requireUser);
// Per-user ceiling on the endpoints that call the AI model.
router.post(
  ["/cvs", "/cvs/:id/review", "/matches/:id/tailor", "/matches/:id/kit", "/matches/:id/interview-prep", "/outreach", "/runs", "/emails"],
  aiLimiter,
);
router.use(profileRouter);
router.use(cvsRouter);
router.use(answersRouter);
router.use(matchesRouter);
router.use(applicationsRouter);
router.use(historyRouter);
router.use(overviewRouter);
router.use(outreachRouter);
router.use(mailboxRouter);
router.use(emailsRouter);
router.use(accountRouter);

export default router;
