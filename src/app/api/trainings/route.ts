import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const trainings = await db.execute(`
      SELECT
        t.*,
        COUNT(r.id) as registration_count
      FROM trainings t
      LEFT JOIN registrations r ON r.training_id = t.id
      GROUP BY t.id
      ORDER BY t.date ASC, t.time ASC
    `);

    return NextResponse.json(trainings.rows);
  } catch (error) {
    console.error("Error fetching trainings:", error);
    return NextResponse.json(
      { error: "Kon trainingen niet ophalen" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
    }

    const body = await request.json();
    const { title, description, date, time, duration, max_participants, requirements } = body;

    if (!title || !date || !time || !duration || !max_participants) {
      return NextResponse.json(
        { error: "Vul alle verplichte velden in" },
        { status: 400 }
      );
    }

    const result = await db.execute({
      sql: `INSERT INTO trainings (title, description, date, time, duration, max_participants, requirements)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [title, description || "", date, time, duration, max_participants, requirements || ""],
    });

    return NextResponse.json({ id: Number(result.lastInsertRowid), success: true }, { status: 201 });
  } catch (error) {
    console.error("Error creating training:", error);
    return NextResponse.json(
      { error: "Kon training niet aanmaken" },
      { status: 500 }
    );
  }
}
