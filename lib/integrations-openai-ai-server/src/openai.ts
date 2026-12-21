import OpenAI from "openai";

let client: OpenAI | undefined;

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `${name} must be set. Did you forget to provision the OpenAI AI integration?`,
    );
  }
  return value;
}

function getOpenAI(): OpenAI {
  if (!client) {
    client = new OpenAI({
      apiKey: requireEnv("AI_INTEGRATIONS_OPENAI_API_KEY"),
      baseURL: requireEnv("AI_INTEGRATIONS_OPENAI_BASE_URL"),
    });
  }
  return client;
}

/**
 * Created on first use so a missing key does not stop the process from
 * serving routes that never call the model (health, sign-in, profile).
 */
export const openai: OpenAI = new Proxy({} as OpenAI, {
  get(_target, prop) {
    const real = getOpenAI();
    const value = Reflect.get(real, prop, real) as unknown;
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(real) : value;
  },
});
