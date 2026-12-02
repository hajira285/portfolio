
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { sql } from "@/lib/db";

async function getUser(request: Request) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  return session?.user ?? null;
}

// Get the logged-in user's favourite projects
export async function GET(request: Request) {
  try {
    const user = await getUser(request);

    if (!user) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    const favourites = await sql`
      SELECT project_id
      FROM project_favourites
      WHERE user_id = ${user.id}
      ORDER BY created_at DESC
    `;

    return NextResponse.json({
      success: true,
      favourites: favourites.map((item) => Number(item.project_id)),
    });
  } catch (error) {
    console.error("Favourite fetch error:", error);

    return NextResponse.json(
      { message: "Could not load favourites." },
      { status: 500 }
    );
  }
}

// Add a project to favourites
export async function POST(request: Request) {
  try {
    const user = await getUser(request);

    if (!user) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const projectId = Number(body.projectId);

    if (!Number.isInteger(projectId) || projectId <= 0) {
      return NextResponse.json(
        { message: "Invalid project ID." },
        { status: 400 }
      );
    }

    await sql`
      INSERT INTO project_favourites (user_id, project_id)
      VALUES (${user.id}, ${projectId})
      ON CONFLICT (user_id, project_id) DO NOTHING
    `;

    return NextResponse.json({
      success: true,
      message: "Project added to favourites.",
    });
  } catch (error) {
    console.error("Favourite save error:", error);

    return NextResponse.json(
      { message: "Could not save favourite." },
      { status: 500 }
    );
  }
}

// Remove a project from favourites
export async function DELETE(request: Request) {
  try {
    const user = await getUser(request);

    if (!user) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const projectId = Number(body.projectId);

    if (!Number.isInteger(projectId) || projectId <= 0) {
      return NextResponse.json(
        { message: "Invalid project ID." },
        { status: 400 }
      );
    }

    await sql`
      DELETE FROM project_favourites
      WHERE user_id = ${user.id}
      AND project_id = ${projectId}
    `;

    return NextResponse.json({
      success: true,
      message: "Project removed from favourites.",
    });
  } catch (error) {
    console.error("Favourite removal error:", error);

    return NextResponse.json(
      { message: "Could not remove favourite." },
      { status: 500 }
    );
  }
}
