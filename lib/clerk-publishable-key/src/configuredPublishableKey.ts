/**
 * Returns the configured Clerk publishable key unchanged.
 * `pk_test_` and `pk_live_` are both kept. An empty value means the key
 * was not configured. The hostname is not an input: deriving `clerk.<host>`
 * discards a real production key and breaks sign-in on any new host.
 */
export function configuredPublishableKey(key: string | undefined | null): string | undefined {
  if (typeof key !== "string") return undefined;
  const value = key.trim();
  return value.length > 0 ? value : undefined;
}
