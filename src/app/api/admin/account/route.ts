
import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { verifyAdminSession } from "@/lib/adminAuth";
import {
  getAdminCredentials,
  hashPassword,
  verifyPassword,
} from "@/lib/adminCredentials";

export async function GET(request: Request) {
  if (!(await verifyAdminSession(request))) {
    return NextResponse.json(
      { success: false, message: "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const admin = await getAdminCredentials();

    return NextResponse.json({
      success: true,
      username: admin.username,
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
  if (!(await verifyAdminSession(request))) {
    return NextResponse.json(
      { success: false, message: "Unauthorized. Please log in again." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();

    const currentPassword = body.currentPassword;
    const newUsername =
      typeof body.newUsername === "string"
        ? body.newUsername.trim()
        : "";
    const newPassword =
      typeof body.newPassword === "string"
        ? body.newPassword
        : "";

    if (
      typeof currentPassword !== "string" ||
      !currentPassword
    ) {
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
        { success: false, message: "New password must be at least 12 characters." },
        { status: 400 }
      );
    }

    const admin = await getAdminCredentials();

    const validPassword = await verifyPassword(
      currentPassword,
      admin.password_hash
    );

    if (!validPassword) {
      return NextResponse.json(
        { success: false, message: "Your current password is incorrect." },
        { status: 401 }
      );
    }

    const username = newUsername || admin.username;
    const passwordHash = newPassword
      ? await hashPassword(newPassword)
      : admin.password_hash;

    const sql = neon(process.env.DATABASE_URL!);

    await sql`
      UPDATE admin_credentials
      SET
        username = ${username},
        password_hash = ${passwordHash},
        session_version = session_version + 1,
        updated_at = NOW()
      WHERE id = 1
    `;

    const response = NextResponse.json({
      success: true,
      message: "Account updated successfully. Please log in again.",
    });

    response.cookies.set("admin_session", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    return response;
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
