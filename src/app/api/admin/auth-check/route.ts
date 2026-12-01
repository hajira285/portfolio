
import { NextResponse } from "next/server";
import { getAdminSession } from "../../../../lib/better-auth-session";

export async function GET() {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json(
      { authenticated: false, message: "Access denied" },
      { status: 401 }
    );
  }

  return NextResponse.json({
    authenticated: true,
    role: session.user.role,
    email: session.user.email,
  });
}
