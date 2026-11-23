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
import interviewCoachRouter from "./interview-coach";
import portfolioRouter, { portfolioPublicRouter } from "./portfolio";
import linkedInPostsRouter from "./linkedinPosts";
import { mailboxPublicRouter, mailboxRouter } from "./mailboxes";
import { requireUser } from "../middlewares/requireUser";
import { aiLimiter } from "../middlewares/rateLimits";

const router: IRouter = Router();

router.use(healthRouter);
router.use(mailboxPublicRouter);
router.use(portfolioPublicRouter);

router.use(requireUser);
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "private, no-store");
  next();
});
// Per-user ceiling on the endpoints that call the AI model.
router.post(
  ["/cvs", "/cvs/:id/review", "/matches/:id/tailor", "/matches/:id/kit", "/matches/:id/interview-prep", "/outreach", "/runs", "/emails", "/interview-coach", "/portfolio/generate", "/linkedin-posts/discover"],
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
router.use(linkedInPostsRouter);
router.use(mailboxRouter);
router.use(emailsRouter);
router.use(accountRouter);
router.use(interviewCoachRouter);
router.use(portfolioRouter);

export default router;
