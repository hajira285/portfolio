
import { neon } from "@neondatabase/serverless";
import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "crypto";

function scryptAsync(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, 64, (error, key) => {
      if (error) reject(error);
      else resolve(key as Buffer);
    });
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await scryptAsync(password, salt);

  return `${salt}:${key.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  try {
    const [salt, savedKey] = storedHash.split(":");

    if (!salt || !savedKey) return false;

    const key = await scryptAsync(password, salt);
    const expected = Buffer.from(savedKey, "hex");

    return (
      key.length === expected.length &&
      timingSafeEqual(key, expected)
    );
  } catch {
    return false;
  }
}

export async function getAdminCredentials() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const sql = neon(databaseUrl);

  const existing = await sql`
    SELECT username, password_hash, session_version
    FROM admin_credentials
    WHERE id = 1
  `;

  if (existing.length > 0) {
    return existing[0];
  }

  const initialPassword = process.env.ADMIN_PASSWORD;

  if (!initialPassword) {
    throw new Error("ADMIN_PASSWORD is not configured.");
  }

  const initialUsername = process.env.ADMIN_USERNAME || "admin";
  const passwordHash = await hashPassword(initialPassword);

  await sql`
    INSERT INTO admin_credentials
      (id, username, password_hash, session_version, updated_at)
    VALUES
      (1, ${initialUsername}, ${passwordHash}, 1, NOW())
    ON CONFLICT (id) DO NOTHING
  `;

  const result = await sql`
    SELECT username, password_hash, session_version
    FROM admin_credentials
    WHERE id = 1
  `;

  if (result.length === 0) {
    throw new Error("Could not initialize admin account.");
  }

  return result[0];
}