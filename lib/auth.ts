import { timingSafeEqual, createHash } from "node:crypto";

export function roleForEmail(email: string): "owner" | "member" {
  const owners = (process.env.OWNER_EMAILS || "").split(",").map((value) => value.trim().toLowerCase());
  return owners.includes(email.trim().toLowerCase()) ? "owner" : "member";
}

export function verifiedGoogleEmail(profile: unknown): string | null {
  if (!profile || typeof profile !== "object") return null;
  const { email, email_verified } = profile as { email?: unknown; email_verified?: unknown };
  if (email_verified !== true || typeof email !== "string") return null;
  const normalized = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) ? normalized : null;
}

export function validOwnerSecret(input: string): boolean {
  const expected = process.env.OWNER_SIGNUP_SECRET;
  if (!expected || !input) return false;

  // Prevent timing attacks by comparing SHA-256 hashes of both values.
  // This ensures constant-time comparison regardless of input length
  // and prevents leaking the secret length via timing side-channels.
  const expectedHash = createHash("sha256").update(expected).digest();
  const inputHash = createHash("sha256").update(input).digest();
  return timingSafeEqual(expectedHash, inputHash);
}

