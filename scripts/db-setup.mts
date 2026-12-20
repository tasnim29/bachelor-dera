// Creates the database named in DATABASE_URL if it is missing. Never drops anything.
import postgres from "postgres";

async function main() {
  const raw = process.env.DATABASE_URL;
  if (!raw || raw.includes("YOUR_PASSWORD")) {
    throw new Error("Put your PostgreSQL password in DATABASE_URL inside .env.local first.");
  }

  const url = new URL(raw);
  const name = decodeURIComponent(url.pathname.slice(1));
  if (!name) throw new Error("DATABASE_URL has no database name.");

  url.pathname = "/postgres";
  const sql = postgres(url.toString(), { max: 1, connect_timeout: 10 });
  try {
    const found = await sql`select 1 from pg_database where datname = ${name}`;
    if (found.length === 0) {
      await sql`create database ${sql(name)}`;
      console.log(`Created database "${name}".`);
    } else {
      console.log(`Database "${name}" already exists.`);
    }
  } finally {
    await sql.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
