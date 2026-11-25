
import { createHmac, timingSafeEqual } from "crypto";
import { neon } from "@neondatabase/serverless";

export async function verifyAdminSession(
  request: Request
): Promise<boolean> {
  const secret = process.env.ADMIN_SESSION_SECRET;
  const databaseUrl = process.env.DATABASE_URL;

  if (!secret || !databaseUrl) return false;

  const cookieHeader = request.headers.get("cookie") || "";

  const sessionCookie = cookieHeader
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith("admin_session="));

  if (!sessionCookie) return false;

  const token = sessionCookie.slice("admin_session=".length);
  const [payload, signature] = token.split(".");

  if (!payload || !signature) return false;

  try {
    const expectedSignature = createHmac("sha256", secret)
      .update(payload)
      .digest("base64url");

    const actual = Buffer.from(signature);
    const expected = Buffer.from(expectedSignature);

    if (
      actual.length !== expected.length ||
      !timingSafeEqual(actual, expected)
    ) {
      return false;
    }

    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    if (
      typeof data.expires !== "number" ||
      data.expires <= Date.now() ||
      typeof data.sessionVersion !== "number"
    ) {
      return false;
    }

    const sql = neon(databaseUrl);

    const result = await sql`
      SELECT session_version
      FROM admin_credentials
      WHERE id = 1
    `;

    if (result.length === 0) return false;

    return Number(result[0].session_version) === data.sessionVersion;
  } catch (error) {
    console.error("Admin session verification error:", error);
    return false;
  }
}
