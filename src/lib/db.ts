import { createClient, Client } from "@libsql/client";

let _db: Client | null = null;

function getDb(): Client {
  if (!_db) {
    _db = createClient({
      url: process.env.TURSO_DATABASE_URL!,
      authToken: process.env.TURSO_AUTH_TOKEN!,
    });
  }
  return _db;
}

const db = new Proxy({} as Client, {
  get(_target, prop) {
    const client = getDb();
    const value = client[prop as keyof Client];
    if (typeof value === "function") {
      return value.bind(client);
    }
    return value;
  },
});

export default db;

export async function initializeDatabase() {
  const client = getDb();
  await client.executeMultiple(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS trainings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      duration TEXT NOT NULL,
      max_participants INTEGER NOT NULL DEFAULT 10,
      requirements TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      training_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      department TEXT NOT NULL,
      email TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (training_id) REFERENCES trainings(id) ON DELETE CASCADE
    );
  `);

  // Migration: add email column if it doesn't exist (for existing databases)
  try {
    await client.execute("ALTER TABLE registrations ADD COLUMN email TEXT");
  } catch {
    // Column already exists - ignore
  }
}
