/**
 * Customer try-on stays off until the shop opens it.
 * Set TRY_ON_ENABLED=true only on a private preview. Production stays closed.
 */
export function isTryOnEnabled(): boolean {
  return process.env.TRY_ON_ENABLED === "true";
}
