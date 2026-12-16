import pino from "pino";

const isProduction = process.env.NODE_ENV === "production";
const redact = [
  "req.headers.authorization",
  "req.headers.cookie",
  "res.headers['set-cookie']",
];

/** Workers have no sonic-boom files. Write the same JSON lines to the console. */
const workerDestination = {
  write(chunk: string) {
    console.log(chunk.endsWith("\n") ? chunk.slice(0, -1) : chunk);
  },
};

export const logger =
  process.env.JOBCAPTAIN_RUNTIME === "cloudflare"
    ? pino({ level: process.env.LOG_LEVEL ?? "info", redact }, workerDestination)
    : pino({
        level: process.env.LOG_LEVEL ?? "info",
        redact,
        ...(isProduction
          ? {}
          : {
              transport: {
                target: "pino-pretty",
                options: { colorize: true },
              },
            }),
      });
