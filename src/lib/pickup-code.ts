import { createHmac, timingSafeEqual } from "node:crypto";

function getPickupSecret() {
  const secret = process.env.PICKUP_CODE_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("Set PICKUP_CODE_SECRET or SUPABASE_SERVICE_ROLE_KEY.");
  return secret;
}

export function hashPickupCode(code: string) {
  return createHmac("sha256", getPickupSecret()).update(code).digest("hex");
}

export function verifyPickupCode(code: string, storedHash: string) {
  const expected = Buffer.from(storedHash, "hex");
  const provided = Buffer.from(hashPickupCode(code), "hex");
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}
