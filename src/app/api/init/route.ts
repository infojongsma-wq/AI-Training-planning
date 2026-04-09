import { NextResponse } from "next/server";
import db, { initializeDatabase } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

export async function GET() {
  return handleInit();
}

export async function POST() {
  return handleInit();
}

async function handleInit() {
  try {
    await initializeDatabase();

    const username = process.env.ADMIN_USERNAME || "admin";
    const password = process.env.ADMIN_PASSWORD || "admin123";

    // Check if admin already exists
    const existing = await db.execute({
      sql: "SELECT id FROM admins WHERE username = ?",
      args: [username],
    });

    if (existing.rows.length === 0) {
      const passwordHash = await hashPassword(password);
      await db.execute({
        sql: "INSERT INTO admins (username, password_hash) VALUES (?, ?)",
        args: [username, passwordHash],
      });
    }

    return NextResponse.json({ message: "Database initialized successfully" });
  } catch (error) {
    console.error("Init error:", error);
    return NextResponse.json(
      { error: "Failed to initialize database" },
      { status: 500 }
    );
  }
}
