import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { sendRegistrationConfirmation } from "@/lib/email";

export async function POST(request: NextRequest) {
  try {
    const { training_id, name, department, email } = await request.json();

    if (!training_id || !name || !department) {
      return NextResponse.json(
        { error: "Vul naam en afdeling in" },
        { status: 400 }
      );
    }

    // Check if training exists and has space
    const training = await db.execute({
      sql: "SELECT title, description, date, time, duration, max_participants, requirements FROM trainings WHERE id = ?",
      args: [training_id],
    });

    if (training.rows.length === 0) {
      return NextResponse.json(
        { error: "Training niet gevonden" },
        { status: 404 }
      );
    }

    const trainingRow = training.rows[0];

    const currentCount = await db.execute({
      sql: "SELECT COUNT(*) as count FROM registrations WHERE training_id = ?",
      args: [training_id],
    });

    const maxParticipants = trainingRow.max_participants as number;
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
      sql: "INSERT INTO registrations (training_id, name, department, email) VALUES (?, ?, ?, ?)",
      args: [training_id, name, department, email || null],
    });

    // Send confirmation email if email provided (don't block on failure)
    let emailStatus: "sent" | "skipped" | "failed" = "skipped";
    if (email) {
      try {
        const mailResult = await sendRegistrationConfirmation({
          to: email,
          name,
          trainingTitle: trainingRow.title as string,
          trainingDate: trainingRow.date as string,
          trainingTime: trainingRow.time as string,
          trainingDuration: trainingRow.duration as string,
          trainingDescription: (trainingRow.description as string) || undefined,
          trainingRequirements: (trainingRow.requirements as string) || undefined,
        });
        emailStatus = mailResult.skipped ? "skipped" : mailResult.success ? "sent" : "failed";
      } catch (e) {
        console.error("Email send error:", e);
        emailStatus = "failed";
      }
    }

    return NextResponse.json(
      { id: Number(result.lastInsertRowid), success: true, emailStatus },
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
