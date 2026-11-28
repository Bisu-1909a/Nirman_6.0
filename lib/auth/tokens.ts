import crypto from "crypto";

/**
 * Generates a high-entropy cryptographically secure access token for patient guest requests.
 * Standard: 32 random bytes (256 bits of entropy) formatted as 64 hex characters.
 */
export function generatePatientAccessToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Computes SHA-256 hash of an access token for safe database storage.
 * The raw token is NEVER stored in the database.
 */
export function hashAccessToken(token: string): string {
  if (!token || typeof token !== "string") {
    return "";
  }
  return crypto.createHash("sha256").update(token.trim()).digest("hex");
}

/**
 * Timing-safe token verification against stored SHA-256 hash.
 * Prevents timing attacks on token comparison.
 */
export function verifyAccessToken(providedToken: string, storedHash: string): boolean {
  if (!providedToken || !storedHash) {
    return false;
  }
  const computedHash = hashAccessToken(providedToken);
  if (computedHash.length !== storedHash.length) {
    return false;
  }
  try {
    return crypto.timingSafeEqual(
      Buffer.from(computedHash, "hex"),
      Buffer.from(storedHash, "hex")
    );
  } catch {
    return false;
  }
}

/**
 * Generates a human-friendly, readable Emergency Case ID.
 * Format: GH-2026-[3-4 uppercase alphanumeric chars], e.g. GH-2026-X84, GH-2026-NS42
 */
export function generateRequestId(prefix: string = "GH-2026"): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Removed ambiguous 0, O, 1, I
  let randomPart = "";
  const bytes = crypto.randomBytes(3);
  for (let i = 0; i < 3; i++) {
    randomPart += chars[bytes[i] % chars.length];
  }
  return `${prefix}-${randomPart}`;
}

/**
 * Sensitive Data Masking: Masks patient contact number.
 * Displays only country code and the last 3-4 digits.
 * Example: "+91 98765 43210" -> "+91 ******3210"
 */
export function maskPhoneNumber(phone?: string | null): string {
  if (!phone) return "Not Provided";
  const cleaned = phone.trim();
  if (cleaned.length <= 4) return "****";
  const last4 = cleaned.slice(-4);
  const start = cleaned.startsWith("+91") ? "+91 " : "";
  return `${start}******${last4}`;
}
