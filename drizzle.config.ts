import { defineConfig } from 'drizzle-kit';

// Load .env from the project folder if there is one (Node 20.12+). Values already set in the shell win.
try {
  process.loadEnvFile();
} catch {
  /* no .env file — fine if DATABASE_URL is set another way */
}

const raw = process.env.DATABASE_URL;
if (!raw) {
  throw new Error(
    'DATABASE_URL is not set. Put it in a .env file in this folder, or run:\n' +
      "  DATABASE_URL='mysql://user:password@host:4000/christmas' DATABASE_SSL=true npm run db:push",
  );
}

let url: URL;
try {
  url = new URL(raw);
} catch {
  throw new Error(
    'DATABASE_URL is not a valid URL. It should look like mysql://user:password@host:4000/christmas. ' +
      'If the password contains @ : / ? # or %, percent-encode those characters (for example @ becomes %40).',
  );
}

export default defineConfig({
  dialect: 'mysql',
  schema: './src/db/schema.ts',
  dbCredentials: {
    host: url.hostname,
    port: Number(url.port) || 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
  },
});