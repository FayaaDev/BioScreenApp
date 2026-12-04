/**
 * Both server entry points need a deployment-provided session signing key.
 * Refuse empty, whitespace-only, or short values before listening.
 */
export function requireSessionSecret(value: string | undefined): string {
  if (!value || value.trim().length < 32) {
    throw new Error("SESSION_SECRET must be set to a randomly generated value at least 32 characters long");
  }
  return value;
}
