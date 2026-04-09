import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
    }

    // Return admin count to verify setup
    const result = await db.execute("SELECT COUNT(*) as count FROM admins");
    return NextResponse.json({
      authenticated: true,
      username: session.username,
      adminCount: result.rows[0].count,
    });
  } catch {
    return NextResponse.json({ authenticated: false });
  }
}
