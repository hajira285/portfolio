import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { neon } from "@neondatabase/serverless";
import { getAdminSession } from "@/lib/better-auth-session";
import { auth } from "@/lib/auth";

export async function GET() {
  const adminSession = await getAdminSession();

  if (!adminSession) {
    return NextResponse.json(
      { success: false, message: "Unauthorized." },
      { status: 401 }
    );
  }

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
      SELECT username
      FROM admin_credentials
      WHERE id = 1
      LIMIT 1
    `;

    return NextResponse.json({
      success: true,
      username: result[0]?.username ?? "",
    });
  } catch (error) {
    console.error("Account fetch error:", error);

    return NextResponse.json(
      { success: false, message: "Could not load account details." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const adminSession = await getAdminSession();

  if (!adminSession) {
    return NextResponse.json(
      { success: false, message: "Unauthorized. Please log in again." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();

    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newUsername =
      typeof body.newUsername === "string" ? body.newUsername.trim() : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

    if (!currentPassword) {
      return NextResponse.json(
        { success: false, message: "Enter your current password." },
        { status: 400 }
      );
    }

    if (!newUsername && !newPassword) {
      return NextResponse.json(
        { success: false, message: "Enter a new username or password." },
        { status: 400 }
      );
    }

    if (newUsername && (newUsername.length < 3 || newUsername.length > 40)) {
      return NextResponse.json(
        { success: false, message: "Username must be 3–40 characters." },
        { status: 400 }
      );
    }

    if (newPassword && newPassword.length < 12) {
      return NextResponse.json(
        {
          success: false,
          message: "New password must be at least 12 characters.",
        },
        { status: 400 }
      );
    }

    // Change the real Better Auth password, not the old custom password hash.
    if (newPassword) {
      try {
        await auth.api.changePassword({
          body: {
            currentPassword,
            newPassword,
            revokeOtherSessions: true,
          },
          headers: await headers(),
        });
      } catch (error) {
        console.error("Better Auth password change error:", error);

        return NextResponse.json(
          {
            success: false,
            message: "Your current password is incorrect or the password could not be changed.",
          },
          { status: 401 }
        );
      }
    } else {
      // If only the username is changing, verify the current password first.
      try {
        await auth.api.verifyPassword({
          body: { password: currentPassword },
          headers: await headers(),
        });
      } catch (error) {
        console.error("Better Auth password verification error:", error);

        return NextResponse.json(
          { success: false, message: "Your current password is incorrect." },
          { status: 401 }
        );
      }
    }

    // The username is retained in the existing admin_credentials table because
    // the current project uses it as an account-setting/display value.
    if (newUsername) {
      const databaseUrl = process.env.DATABASE_URL;

      if (!databaseUrl) {
        return NextResponse.json(
          { success: false, message: "Database connection is not configured." },
          { status: 500 }
        );
      }

      const sql = neon(databaseUrl);
      await sql`
        UPDATE admin_credentials
        SET username = ${newUsername}, updated_at = NOW()
        WHERE id = 1
      `;
    }

    return NextResponse.json({
      success: true,
      message: "Account updated successfully.",
    });
  } catch (error) {
    console.error("Account update error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not update account. Please try again.",
      },
      { status: 500 }
    );
  }
}
