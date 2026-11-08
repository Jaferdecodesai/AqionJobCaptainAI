export default {
  async scheduled(_event, env, ctx) {
    const origin = String(env.API_ORIGIN || "").replace(/\/$/, "");
    if (!origin || !env.CRON_SECRET) return;
    ctx.waitUntil(
      fetch(`${origin}/api/internal/jobs/tick`, {
        method: "POST",
        headers: { "x-cron-secret": env.CRON_SECRET },
      }),
    );
  },
};
