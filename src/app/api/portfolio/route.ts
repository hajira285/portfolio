import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/better-auth-session";

export async function GET() {
  try {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      return NextResponse.json(
        { success: false, message: "Database connection is not configured." },
        { status: 500 }
      );
    }

    const sql = neon(databaseUrl);
    const result = await sql`
      SELECT content, updated_at
      FROM portfolio_content
      WHERE id = 1
    `;

    return NextResponse.json({
      success: true,
      content: result[0]?.content ?? {},
      updatedAt: result[0]?.updated_at ?? null,
    });
  } catch (error) {
    console.error("Portfolio fetch error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load portfolio data" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const adminSession = await getAdminSession();

  if (!adminSession) {
    return NextResponse.json(
      { success: false, message: "Unauthorized. Admin access is required." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      return NextResponse.json(
        { success: false, message: "Database connection is not configured." },
        { status: 500 }
      );
    }

    const sql = neon(databaseUrl);

    await sql`
      INSERT INTO portfolio_content (id, content, updated_at)
      VALUES (1, ${JSON.stringify(body)}::jsonb, NOW())
      ON CONFLICT (id)
      DO UPDATE SET
        content = EXCLUDED.content,
        updated_at = NOW()
    `;

    return NextResponse.json({
      success: true,
      message: "Portfolio saved successfully!",
    });
  } catch (error) {
    console.error("Portfolio save error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to save portfolio" },
      { status: 500 }
    );
  }
}
