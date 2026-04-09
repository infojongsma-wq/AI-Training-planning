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
