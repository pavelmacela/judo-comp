import { db } from './client.js';
import { users } from '@judo-comp/db-schema';
import { nanoid } from 'nanoid';
import { createHash } from 'crypto';
import { eq } from 'drizzle-orm';

function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex');
}

async function seed() {
  console.log('[SEED] Seeding database...');

  const existingAdmin = await db.select().from(users).where(eq(users.username, 'admin')).get();

  if (!existingAdmin) {
    await db.insert(users).values({
      id: nanoid(),
      username: 'admin',
      passwordHash: hashPassword('admin1234'),
      displayName: 'Administrador',
      role: 'admin',
      isActive: true,
    });
    console.log('[SEED] Created admin user (admin / admin1234)');
  }

  console.log('[SEED] Done');
}

seed();
