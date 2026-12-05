import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/** Envelope encryption for payment credentials. Never send plaintext to browsers or logs.
 * A dedicated 32-byte key must be supplied through a server-side secret manager.
 * No fallback key is allowed. Key rotation requires a separate migration procedure.
 */
function key(): Buffer {
  const encoded = process.env.AREES_PAYMENT_CREDENTIALS_KEY;
  if (!encoded) throw new Error("Payment credential encryption is not configured");
  const bytes = Buffer.from(encoded, "base64");
  if (bytes.length !== 32 || bytes.toString("base64") !== encoded) {
    throw new Error("Payment credential encryption key must be 32 bytes in canonical base64");
  }
  return bytes;
}
export function encryptPaymentSecret(value: string): string {
  if (!value || value.length > 8192) throw new Error("Invalid payment credential length");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), ciphertext.toString("base64url")].join(".");
}
export function decryptPaymentSecret(envelope: string): string {
  const [version, iv, tag, data, extra] = envelope.split(".");
  if (version !== "v1" || !iv || !tag || !data || extra) throw new Error("Unsupported credential envelope");
  const nonce = Buffer.from(iv, "base64url");
  const authTag = Buffer.from(tag, "base64url");
  if (nonce.length !== 12 || authTag.length !== 16) throw new Error("Invalid credential envelope");
  const decipher = createDecipheriv("aes-256-gcm", key(), nonce);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}
