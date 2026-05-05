import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { backupSnapshots, competitions } from '@judo-comp/db-schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { copyFile, mkdir, readdir, stat, writeFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import { execSync } from 'child_process';

const BACKUP_DIR = './data/backups';
if (!existsSync(BACKUP_DIR)) await mkdir(BACKUP_DIR, { recursive: true });

const DB_PATH = process.env.DB_PATH || './data/judo-comp.db';

let autoBackupTimer: ReturnType<typeof setInterval> | null = null;
let usbWatcher: ReturnType<typeof setInterval> | null = null;

async function detectUSBDrives(): Promise<string[]> {
  try {
    if (process.platform === 'win32') {
      const out = execSync('wmic logicaldisk where drivetype=2 get deviceid', { encoding: 'utf-8' });
      return out.split(/\r?\n/).filter(l => l.match(/^[A-Z]:/)).map(l => l.trim() + '\\');
    } else if (process.platform === 'darwin') {
      const dirs = await readdir('/Volumes');
      return dirs.filter(d => d !== 'Macintosh HD').map(d => `/Volumes/${d}`);
    } else {
      const username = process.env.USER || 'root';
      const dirs = await readdir(`/media/${username}`).catch(() => [] as string[]);
      return dirs.map(d => `/media/${username}/${d}`);
    }
  } catch { return []; }
}

async function makeBackup(competitionId?: string, type: string = 'manual'): Promise<{ filename: string; size: number; path: string }> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `judo-comp-backup_${timestamp}.db`;
  const filepath = join(BACKUP_DIR, filename);
  await copyFile(DB_PATH, filepath);
  const stats = await stat(filepath);

  await db.insert(backupSnapshots).values({
    id: nanoid(), competitionId: competitionId || null, filename, fileSizeBytes: stats.size,
    backupType: type, storageLocation: filepath,
  });

  return { filename, size: stats.size, path: filepath };
}

async function copyToUSB(srcPath: string, usbPath: string) {
  const judoFolder = join(usbPath, 'JudoComp-Backups');
  if (!existsSync(judoFolder)) await mkdir(judoFolder, { recursive: true });
  const dest = join(judoFolder, srcPath.split(/[\\/]/).pop()!);
  await copyFile(srcPath, dest);
  return dest;
}

export const backupRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', async () => await db.select().from(backupSnapshots).all());

  fastify.post<{ Body: { competitionId?: string } }>(
    '/manual',
    async (request) => {
      const { competitionId } = request.body as any;
      const result = await makeBackup(competitionId, 'manual');
      return result;
    }
  );

  fastify.get('/usb-status', async () => {
    const drives = await detectUSBDrives();
    return { drives, count: drives.length };
  });

  fastify.post('/copy-to-usb', async (request, reply) => {
    const drives = await detectUSBDrives();
    if (drives.length === 0) return reply.status(404).send({ error: 'No se detecta USB' });

    const backup = await makeBackup(undefined, 'manual_usb');
    const dests = await Promise.all(drives.map(d => copyToUSB(backup.path, d).catch(() => null)));
    return { backup, copiedTo: dests.filter(Boolean) };
  });

  fastify.post<{ Body: { intervalMinutes?: number; copyToUSB?: boolean } }>(
    '/auto-start',
    async (request) => {
      const { intervalMinutes = 5, copyToUSB: alsoCopyUSB = true } = request.body as any;
      if (autoBackupTimer) clearInterval(autoBackupTimer);

      autoBackupTimer = setInterval(async () => {
        try {
          const backup = await makeBackup(undefined, 'auto');
          if (alsoCopyUSB) {
            const drives = await detectUSBDrives();
            for (const d of drives) await copyToUSB(backup.path, d).catch(() => {});
          }
          console.log('[BACKUP] Auto backup created:', backup.filename);
        } catch (e) { console.error('[BACKUP] Auto backup failed:', e); }
      }, intervalMinutes * 60 * 1000);

      // USB watcher: detect new drives every 30s
      if (usbWatcher) clearInterval(usbWatcher);
      let lastDrives: string[] = [];
      usbWatcher = setInterval(async () => {
        const current = await detectUSBDrives();
        const newDrives = current.filter(d => !lastDrives.includes(d));
        if (newDrives.length > 0) {
          console.log('[BACKUP] New USB detected:', newDrives);
          const backup = await makeBackup(undefined, 'usb_inserted').catch(() => null);
          if (backup) {
            for (const d of newDrives) await copyToUSB(backup.path, d).catch(() => {});
          }
        }
        lastDrives = current;
      }, 30000);

      return { started: true, intervalMinutes, copyToUSB: alsoCopyUSB };
    }
  );

  fastify.post('/auto-stop', async () => {
    if (autoBackupTimer) clearInterval(autoBackupTimer);
    if (usbWatcher) clearInterval(usbWatcher);
    autoBackupTimer = null;
    usbWatcher = null;
    return { stopped: true };
  });

  fastify.delete<{ Params: { id: string } }>('/:id', async (request) => {
    const { id } = request.params;
    await db.delete(backupSnapshots).where(eq(backupSnapshots.id, id));
    return { deleted: true };
  });
};
