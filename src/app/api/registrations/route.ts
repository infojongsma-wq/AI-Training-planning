import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { training_id, name, department } = await request.json();

    if (!training_id || !name || !department) {
      return NextResponse.json(
        { error: "Vul naam en afdeling in" },
        { status: 400 }
      );
    }

    // Check if training exists and has space
    const training = await db.execute({
      sql: "SELECT max_participants FROM trainings WHERE id = ?",
      args: [training_id],
    });

    if (training.rows.length === 0) {
      return NextResponse.json(
        { error: "Training niet gevonden" },
        { status: 404 }
      );
    }

    const currentCount = await db.execute({
      sql: "SELECT COUNT(*) as count FROM registrations WHERE training_id = ?",
      args: [training_id],
    });

    const maxParticipants = training.rows[0].max_participants as number;
    const count = currentCount.rows[0].count as number;

    if (count >= maxParticipants) {
      return NextResponse.json(
        { error: "Deze training is vol" },
        { status: 400 }
      );
    }

    // Check for duplicate registration (case-insensitive on name + department)
    const duplicate = await db.execute({
      sql: `SELECT id FROM registrations
            WHERE training_id = ?
            AND LOWER(TRIM(name)) = LOWER(TRIM(?))
            AND LOWER(TRIM(department)) = LOWER(TRIM(?))`,
      args: [training_id, name, department],
    });

    if (duplicate.rows.length > 0) {
      return NextResponse.json(
        { error: "Je bent al aangemeld voor deze training" },
        { status: 400 }
      );
    }

    const result = await db.execute({
      sql: "INSERT INTO registrations (training_id, name, department) VALUES (?, ?, ?)",
      args: [training_id, name, department],
    });

    return NextResponse.json(
      { id: Number(result.lastInsertRowid), success: true },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating registration:", error);
    return NextResponse.json(
      { error: "Kon registratie niet aanmaken" },
      { status: 500 }
    );
  }
}
