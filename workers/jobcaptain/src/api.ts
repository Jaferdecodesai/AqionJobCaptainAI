import { createServer } from "node:http";
import { handleAsNodeRequest } from "cloudflare:node";
import app from "../../../artifacts/api-server/src/app";
import { executionContext } from "../../../artifacts/api-server/src/lib/background";
import { seedEmployers } from "../../../artifacts/api-server/src/lib/employers";
import { runSchedulerTick } from "../../../artifacts/api-server/src/lib/schedule";
import { d1Context, type D1Binding } from "./d1-db";

const PORT = 8787;
const server = createServer(app);
server.listen(PORT);

type WaitCtx = { waitUntil(promise: Promise<unknown>): void };

export function handleApi(request: Request, database: D1Binding, ctx: WaitCtx): Promise<Response> {
  return d1Context.run(database, () => executionContext.run(ctx, () => handleAsNodeRequest(PORT, request)));
}

/** Gulf-time scans and mailbox retries. The Node setInterval does not run here. */
export function runCron(database: D1Binding, ctx: WaitCtx): Promise<void> {
  return d1Context.run(database, () =>
    executionContext.run(ctx, async () => {
      await seedEmployers();
      await runSchedulerTick();
    }),
  );
}
