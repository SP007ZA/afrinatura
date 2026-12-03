import 'dotenv/config';
import type { Config } from 'drizzle-kit';

export default {
  schema: './app/lib/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL! },  // direct, not pooled
} satisfies Config;