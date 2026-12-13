import app from "./app";
import { logger } from "./lib/logger";
import { startScheduler } from "./lib/schedule";
import { logLinkedInStartup } from "./lib/linkedinApply";
import { localPreviewEnabled } from "./lib/localPreview";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
  logLinkedInStartup();
  if (localPreviewEnabled()) {
    logger.info("Local preview is on. Employer scans, scheduled runs, and mailbox jobs stay off.");
  } else {
    startScheduler().catch((err) => logger.error({ err }, "Scheduler failed to start"));
  }
});
