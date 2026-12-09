import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

import * as schema from "./schema";

const globalForDb = globalThis as unknown as { pool?: mysql.Pool };

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (!globalForDb.pool) {
    globalForDb.pool = mysql.createPool({
      uri: url,
      timezone: "Z",
      dateStrings: true,
      connectionLimit: 5,
    });
  }
  return drizzle(globalForDb.pool, { schema, mode: "default" });
}
