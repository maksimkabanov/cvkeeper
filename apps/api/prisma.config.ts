import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Not `env('DATABASE_URL')`: it throws in every command when the variable is unset, also in `prisma generate`, which
// needs no database. Commands that do need one still fail without it.
const url = process.env.DATABASE_URL;

export default defineConfig({
  schema: './schema.prisma',
  ...(url ? { datasource: { url } } : {}),
});
