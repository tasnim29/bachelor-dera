// Puts a backup from the nightly email into an empty database that already has its tables:
//   DATABASE_URL=... node scripts/restore-backup.mts bachelor-dera-2027-01-31.json.gz
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import postgres from "postgres";

const [file] = process.argv.slice(2);
if (!file || !process.env.DATABASE_URL) throw new Error("Give the backup file, and set DATABASE_URL");
const url = new URL(process.env.DATABASE_URL);
url.searchParams.delete("channel_binding");

const tables = Object.entries<object[]>(JSON.parse(gunzipSync(readFileSync(file)).toString()));
const sql = postgres(url.href, { max: 1 });
try {
  // All or nothing.
  await sql.begin(async (tx) => {
    for (const [name, rows] of tables) {
      const [{ used }] = await tx`select exists (select from ${tx(name)}) as used`;
      if (used) throw new Error(`Nothing was changed: "${name}" already has data. Use an empty database.`);
      await tx`insert into ${tx(name)} select * from jsonb_populate_recordset(null::${tx(name)}, ${tx.json(rows as never)})`;
      console.log(name, rows.length);
    }
    // Uploaded photos aren't in the backup.
    await tx`update "user" set image = null where image like 'upload:%'`;
  });
  console.log("Restored. Everyone needs to choose a new password with \"Forgot your password?\".");
} finally {
  await sql.end();
}
