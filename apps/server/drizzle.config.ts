import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: '../../packages/db-schema/src/schema.ts',
  out: './src/db/migrations',
  dialect: 'sqlite',
  dbCredentials: {
    url: 'file:./data/judo-comp.db',
  },
});
