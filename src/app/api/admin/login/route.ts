
import { NextResponse } from "next/server";
import { createHmac } from "crypto";
import {
  getAdminCredentials,
  verifyPassword,
} from "@/lib/adminCredentials";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      return NextResponse.json(
        { success: false, message: "Enter your username and password." },
        { status: 400 }
      );
    }

    const secret = process.env.ADMIN_SESSION_SECRET;

    if (!secret) {
      return NextResponse.json(
        { success: false, message: "Server security is not configured." },
        { status: 500 }
      );
    }

    const admin = await getAdminCredentials();

    if (username.trim() !== admin.username) {
      return NextResponse.json(
        { success: false, message: "Incorrect username or password." },
        { status: 401 }
      );
    }

    const validPassword = await verifyPassword(
      password,
      admin.password_hash
    );

    if (!validPassword) {
      return NextResponse.json(
        { success: false, message: "Incorrect username or password." },
        { status: 401 }
      );
    }

    const expires = Date.now() + 7 * 24 * 60 * 60 * 1000;

    const payload = Buffer.from(
      JSON.stringify({
        expires,
        sessionVersion: admin.session_version,
      })
    ).toString("base64url");

    const signature = createHmac("sha256", secret)
      .update(payload)
      .digest("base64url");

    const response = NextResponse.json({
      success: true,
      message: "Login successful.",
    });

    response.cookies.set(
      "admin_session",
      `${payload}.${signature}`,
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60,
      }
    );

    return response;
  } catch (error) {
    console.error("Admin login error:", error);

    return NextResponse.json(
      { success: false, message: "Login failed. Please try again." },
      { status: 500 }
    );
  }
}
