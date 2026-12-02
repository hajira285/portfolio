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
