import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const training = await db.execute({
      sql: "SELECT * FROM trainings WHERE id = ?",
      args: [id],
    });

    if (training.rows.length === 0) {
      return NextResponse.json(
        { error: "Training niet gevonden" },
        { status: 404 }
      );
    }

    const registrations = await db.execute({
      sql: "SELECT id, name, department, created_at FROM registrations WHERE training_id = ? ORDER BY created_at ASC",
      args: [id],
    });

    return NextResponse.json({
      ...training.rows[0],
      registrations: registrations.rows,
      registration_count: registrations.rows.length,
    });
  } catch (error) {
    console.error("Error fetching training:", error);
    return NextResponse.json(
      { error: "Kon training niet ophalen" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { title, description, date, time, duration, max_participants, requirements } = body;

    if (!title || !date || !time || !duration || !max_participants) {
      return NextResponse.json(
        { error: "Vul alle verplichte velden in" },
        { status: 400 }
      );
    }

    // Check that new max is not lower than current registrations
    const regCount = await db.execute({
      sql: "SELECT COUNT(*) as count FROM registrations WHERE training_id = ?",
      args: [id],
    });
    const currentRegistrations = regCount.rows[0].count as number;

    if (max_participants < currentRegistrations) {
      return NextResponse.json(
        {
          error: `Max. deelnemers kan niet lager dan ${currentRegistrations} zijn (huidig aantal aanmeldingen)`,
        },
        { status: 400 }
      );
    }

    const result = await db.execute({
      sql: `UPDATE trainings
            SET title = ?, description = ?, date = ?, time = ?, duration = ?, max_participants = ?, requirements = ?
            WHERE id = ?`,
      args: [title, description || "", date, time, duration, max_participants, requirements || "", id],
    });

    if (result.rowsAffected === 0) {
      return NextResponse.json({ error: "Training niet gevonden" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating training:", error);
    return NextResponse.json(
      { error: "Kon training niet bijwerken" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
    }

    const { id } = await params;

    await db.execute({
      sql: "DELETE FROM registrations WHERE training_id = ?",
      args: [id],
    });
    await db.execute({
      sql: "DELETE FROM trainings WHERE id = ?",
      args: [id],
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting training:", error);
    return NextResponse.json(
      { error: "Kon training niet verwijderen" },
      { status: 500 }
    );
  }
}
