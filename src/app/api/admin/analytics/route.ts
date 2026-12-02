import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getAdminSession } from "@/lib/better-auth-session";

type UserRow = {
  id: string;
  name: string | null;
  email: string;
  createdAt: string | Date;
};

type FavouriteRow = {
  project_id: number | string;
  total: number | string;
};

export async function GET() {
  const adminSession = await getAdminSession();

  if (!adminSession) {
    return NextResponse.json(
      { success: false, message: "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const [userCountRows, activeSessionRows, favouriteCountRows, users, favourites] =
      await Promise.all([
        sql`SELECT COUNT(*)::int AS total FROM "user"`,
        sql`SELECT COUNT(*)::int AS total FROM "session" WHERE "expiresAt" > NOW()`,
        sql`SELECT COUNT(*)::int AS total FROM project_favourites`,
        sql`
          SELECT id, name, email, "createdAt"
          FROM "user"
          ORDER BY "createdAt" DESC
          LIMIT 8
        `,
        sql`
          SELECT project_id, COUNT(*)::int AS total
          FROM project_favourites
          GROUP BY project_id
          ORDER BY total DESC, project_id ASC
          LIMIT 10
        `,
      ]);

    const portfolioRows = await sql`
      SELECT content
      FROM portfolio_content
      WHERE id = 1
      LIMIT 1
    `;

    const content = portfolioRows[0]?.content as
      | { projects?: Array<{ id: number; title: string }> }
      | undefined;
    const projects = Array.isArray(content?.projects) ? content.projects : [];

    const projectTitles = new Map(
      projects.map((project) => [Number(project.id), project.title])
    );

    const popularProjects = (favourites as FavouriteRow[]).map((item) => ({
      projectId: Number(item.project_id),
      title: projectTitles.get(Number(item.project_id)) ?? `Project #${item.project_id}`,
      favourites: Number(item.total),
    }));

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers: Number(userCountRows[0]?.total ?? 0),
        activeSessions: Number(activeSessionRows[0]?.total ?? 0),
        totalFavourites: Number(favouriteCountRows[0]?.total ?? 0),
        totalProjects: projects.length,
      },
      recentUsers: (users as UserRow[]).map((user) => ({
        id: user.id,
        name: user.name || "Unnamed user",
        email: user.email,
        createdAt: user.createdAt,
      })),
      popularProjects,
    });
  } catch (error) {
    console.error("Admin analytics error:", error);
    return NextResponse.json(
      { success: false, message: "Could not load analytics. Check the database table names and schema." },
      { status: 500 }
    );
  }
}
