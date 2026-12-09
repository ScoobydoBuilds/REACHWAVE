import crypto from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // Standard 96-bit IV for AES-GCM
const AUTH_TAG_LENGTH = 16; // Standard 128-bit auth tag

/**
 * Derives a consistent 32-byte key from TOKEN_ENCRYPTION_KEY.
 * Strictly fails closed in non-test environments if TOKEN_ENCRYPTION_KEY is missing or < 32 chars.
 */
function getEncryptionKey(): Buffer {
  const raw = process.env.TOKEN_ENCRYPTION_KEY?.trim() || "";

  if (!raw) {
    if (process.env.NODE_ENV === "test") {
      return crypto
        .createHash("sha256")
        .update("looply_default_test_secret_key_32bytes_min!")
        .digest();
    }
    throw new Error(
      "Missing required TOKEN_ENCRYPTION_KEY: must be at least 32 characters in non-test environments"
    );
  }

  if (raw.length < 32) {
    throw new Error(
      "Weak TOKEN_ENCRYPTION_KEY: must be at least 32 characters"
    );
  }

  // Use SHA-256 to ensure exactly 32 bytes regardless of secret length >= 32
  return crypto.createHash("sha256").update(raw).digest();
}

/**
 * Encrypts a plaintext string using AES-256-GCM authenticated encryption.
 * Output format: `iv:authTag:ciphertext` in hexadecimal.
 */
export function encryptToken(plainText: string): string {
  if (!plainText) {
    throw new Error("Cannot encrypt empty token");
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  let encrypted = cipher.update(plainText, "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");

  return `${iv.toString("hex")}:${authTag}:${encrypted}`;
}

/**
 * Decrypts an AES-256-GCM encrypted token string.
 * Validates the authentication tag to guarantee ciphertext integrity and authenticity.
 */
export function decryptToken(encryptedPayload: string): string {
  if (!encryptedPayload) {
    throw new Error("Cannot decrypt empty payload");
  }

  const parts = encryptedPayload.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted token format: expected iv:authTag:ciphertext");
  }

  const [ivHex, authTagHex, cipherTextHex] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(cipherTextHex, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}
