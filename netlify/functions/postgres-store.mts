import { neon } from '@neondatabase/serverless';

export type SongRecord = Record<string, unknown>;

export interface BackupSummary {
  id: string;
  createdAt: string;
  reason: string;
  songCount: number;
  version: string;
}

export interface BackupRecord extends BackupSummary {
  songs: SongRecord[];
}

export interface TrashRecord {
  id: string;
  deletedAt: string;
  song: SongRecord;
}

const MAX_BACKUPS = 30;
const MAX_TRASH_ITEMS = 500;
const TRASH_RETENTION_DAYS = 90;

let schemaReady: Promise<void> | null = null;

const connectionString = () => {
  const value = process.env.DATABASE_URL || process.env.NETLIFY_DATABASE_URL;
  if (!value) throw new Error('DATABASE_NOT_CONFIGURED');
  return value;
};

const database = () => neon(connectionString());

export const ensureSchema = async () => {
  if (!schemaReady) {
    const sql = database();
    schemaReady = sql.transaction((tx) => [
      tx`CREATE TABLE IF NOT EXISTS navi_songbook_state (
        id smallint PRIMARY KEY CHECK (id = 1),
        songs jsonb NOT NULL,
        version text NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      )`,
      tx`CREATE TABLE IF NOT EXISTS navi_songbook_backups (
        id text PRIMARY KEY,
        created_at timestamptz NOT NULL DEFAULT now(),
        reason text NOT NULL,
        song_count integer NOT NULL,
        version text NOT NULL,
        songs jsonb NOT NULL
      )`,
      tx`CREATE INDEX IF NOT EXISTS navi_songbook_backups_created_at_idx
        ON navi_songbook_backups (created_at DESC)`,
      tx`CREATE TABLE IF NOT EXISTS navi_songbook_trash (
        id text PRIMARY KEY,
        deleted_at timestamptz NOT NULL DEFAULT now(),
        song jsonb NOT NULL
      )`,
      tx`CREATE INDEX IF NOT EXISTS navi_songbook_trash_deleted_at_idx
        ON navi_songbook_trash (deleted_at DESC)`,
    ]).then(() => undefined).catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
};

export const loadSongs = async (): Promise<{ songs: SongRecord[]; version: string } | null> => {
  await ensureSchema();
  const sql = database();
  const rows = await sql`SELECT songs, version FROM navi_songbook_state WHERE id = 1`;
  if (!rows[0]) return null;
  return { songs: rows[0].songs as SongRecord[], version: String(rows[0].version) };
};

export const repairSongVersion = async (currentVersion: string, nextVersion: string): Promise<boolean> => {
  await ensureSchema();
  const sql = database();
  const rows = await sql`UPDATE navi_songbook_state
    SET version = ${nextVersion}, updated_at = now()
    WHERE id = 1 AND version = ${currentVersion}
    RETURNING version`;
  return Boolean(rows[0]);
};

export const loadBackupIndex = async (): Promise<BackupSummary[]> => {
  await ensureSchema();
  const sql = database();
  const rows = await sql`SELECT id, created_at, reason, song_count, version
    FROM navi_songbook_backups ORDER BY created_at DESC LIMIT ${MAX_BACKUPS}`;
  return rows.map((row) => ({
    id: String(row.id),
    createdAt: new Date(row.created_at as string).toISOString(),
    reason: String(row.reason),
    songCount: Number(row.song_count),
    version: String(row.version),
  }));
};

export const loadBackup = async (id: string): Promise<BackupRecord | null> => {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return null;
  await ensureSchema();
  const sql = database();
  const rows = await sql`SELECT id, created_at, reason, song_count, version, songs
    FROM navi_songbook_backups WHERE id = ${id}`;
  const row = rows[0];
  if (!row) return null;
  return {
    id: String(row.id),
    createdAt: new Date(row.created_at as string).toISOString(),
    reason: String(row.reason),
    songCount: Number(row.song_count),
    version: String(row.version),
    songs: row.songs as SongRecord[],
  };
};

export const loadTrash = async (): Promise<TrashRecord[]> => {
  await ensureSchema();
  const sql = database();
  await sql`DELETE FROM navi_songbook_trash
    WHERE deleted_at < now() - (${TRASH_RETENTION_DAYS} * interval '1 day')`;
  const rows = await sql`SELECT id, deleted_at, song FROM navi_songbook_trash
    ORDER BY deleted_at DESC LIMIT ${MAX_TRASH_ITEMS}`;
  return rows.map((row) => ({
    id: String(row.id),
    deletedAt: new Date(row.deleted_at as string).toISOString(),
    song: row.song as SongRecord,
  }));
};

export const emptyTrash = async (): Promise<number> => {
  await ensureSchema();
  const sql = database();
  const rows = await sql`DELETE FROM navi_songbook_trash RETURNING id`;
  return rows.length;
};

interface CommitOptions {
  expectedVersion: string;
  nextSongs: SongRecord[];
  nextVersion: string;
  backupId: string;
  reason: string;
  currentSongs: SongRecord[];
  trashEntries?: TrashRecord[];
  removeTrashIds?: string[];
}

export const commitSongs = async (options: CommitOptions): Promise<boolean> => {
  await ensureSchema();
  const sql = database();
  const trashEntries = options.trashEntries || [];
  const removeTrashIds = options.removeTrashIds || [];
  const rows = await sql`
    WITH current_state AS (
      SELECT version FROM navi_songbook_state WHERE id = 1
    ), permission AS (
      SELECT 1 AS ok
      WHERE COALESCE((SELECT version FROM current_state), ${options.expectedVersion}) = ${options.expectedVersion}
    ), backup AS (
      INSERT INTO navi_songbook_backups (id, reason, song_count, version, songs)
      SELECT ${options.backupId}, ${options.reason}, ${options.currentSongs.length},
             ${options.expectedVersion}, ${JSON.stringify(options.currentSongs)}::jsonb
      FROM permission
      RETURNING id
    ), trash_insert AS (
      INSERT INTO navi_songbook_trash (id, deleted_at, song)
      SELECT item->>'id', (item->>'deletedAt')::timestamptz, item->'song'
      FROM permission, jsonb_array_elements(${JSON.stringify(trashEntries)}::jsonb) AS item
      ON CONFLICT (id) DO NOTHING
      RETURNING id
    ), trash_remove AS (
      DELETE FROM navi_songbook_trash
      WHERE id IN (
        SELECT jsonb_array_elements_text(${JSON.stringify(removeTrashIds)}::jsonb)
      ) AND EXISTS (SELECT 1 FROM permission)
      RETURNING id
    ), saved AS (
      INSERT INTO navi_songbook_state (id, songs, version, updated_at)
      SELECT 1, ${JSON.stringify(options.nextSongs)}::jsonb, ${options.nextVersion}, now()
      FROM permission
      ON CONFLICT (id) DO UPDATE SET
        songs = EXCLUDED.songs,
        version = EXCLUDED.version,
        updated_at = now()
      WHERE navi_songbook_state.version = ${options.expectedVersion}
      RETURNING version
    )
    SELECT version FROM saved`;

  if (!rows[0]) return false;
  await sql`DELETE FROM navi_songbook_backups WHERE id IN (
    SELECT id FROM navi_songbook_backups ORDER BY created_at DESC OFFSET ${MAX_BACKUPS}
  )`;
  await sql`DELETE FROM navi_songbook_trash WHERE id IN (
    SELECT id FROM navi_songbook_trash ORDER BY deleted_at DESC OFFSET ${MAX_TRASH_ITEMS}
  )`;
  return true;
};

export const createManualBackup = async (
  id: string,
  songs: SongRecord[],
  version: string,
  reason: string,
): Promise<boolean> => {
  await ensureSchema();
  const sql = database();
  const rows = await sql`
    INSERT INTO navi_songbook_backups (id, reason, song_count, version, songs)
    SELECT ${id}, ${reason}, ${songs.length}, ${version}, ${JSON.stringify(songs)}::jsonb
    WHERE COALESCE((SELECT version FROM navi_songbook_state WHERE id = 1), ${version}) = ${version}
    RETURNING id`;
  if (!rows[0]) return false;
  await sql`DELETE FROM navi_songbook_backups WHERE id IN (
    SELECT id FROM navi_songbook_backups ORDER BY created_at DESC OFFSET ${MAX_BACKUPS}
  )`;
  return true;
};

export const limits = {
  backupLimit: MAX_BACKUPS,
  trashRetentionDays: TRASH_RETENTION_DAYS,
};
