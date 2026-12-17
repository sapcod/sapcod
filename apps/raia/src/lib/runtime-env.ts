import fs from "node:fs";
import path from "node:path";

/**
 * Loads `.env` from `process.cwd()` without overwriting existing environment variables,
 * and ensures SQLite `DATABASE_URL` resolves reliably in Next.js standalone mode.
 */
export function ensureRuntimeEnvLoaded() {
  const envPath = path.join(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      if (process.env[key] !== undefined && process.env[key] !== "") continue;
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  }

  const isStandalone = fs.existsSync(path.join(process.cwd(), "server.js"));
  if (
    (process.env.NODE_ENV === "production" || isStandalone) &&
    (!process.env.APP_URL || /:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(process.env.APP_URL))
  ) {
    process.env.APP_URL = "https://demo.sapcod.com";
  }

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl || dbUrl === "file:./dev.db" || dbUrl === "file:./prisma/dev.db") {
    const prismaDb = path.join(process.cwd(), "prisma", "dev.db");
    const rootDb = path.join(process.cwd(), "dev.db");
    if (fs.existsSync(prismaDb)) {
      process.env.DATABASE_URL = `file:${prismaDb}`;
    } else if (fs.existsSync(rootDb)) {
      process.env.DATABASE_URL = `file:${rootDb}`;
    } else {
      process.env.DATABASE_URL = `file:${prismaDb}`;
    }
  }
}
