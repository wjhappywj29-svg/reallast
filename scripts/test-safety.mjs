import assert from 'node:assert/strict';
import { readFile, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { transform } from 'esbuild';

class MemoryStore {
  constructor() {
    this.values = new Map();
  }

  async get(key, options = {}) {
    if (!this.values.has(key)) return null;
    const value = this.values.get(key);
    if (options.type === 'json') return JSON.parse(String(value));
    return value;
  }

  async setJSON(key, value) {
    this.values.set(key, JSON.stringify(value));
  }

  async set(key, value) {
    this.values.set(key, value);
  }

  async delete(key) {
    this.values.delete(key);
  }
}

const store = new MemoryStore();
globalThis.__naviTestGetStore = () => store;
process.env.NAVI_ADMIN_ID = 'navi';
process.env.NAVI_ADMIN_PASSWORD = 'test-only-password';

const database = { songs: null, version: null, backups: [], trash: [] };
globalThis.__naviPostgresMock = {
  limits: { backupLimit: 30, trashRetentionDays: 90 },
  loadSongs: async () => database.songs === null ? null : { songs: database.songs, version: database.version },
  loadBackupIndex: async () => database.backups.map(({ songs, ...summary }) => summary),
  loadBackup: async (id) => database.backups.find((item) => item.id === id) || null,
  loadTrash: async () => database.trash,
  emptyTrash: async () => {
    const count = database.trash.length;
    database.trash = [];
    return count;
  },
  repairSongVersion: async (currentVersion, nextVersion) => {
    if (database.version !== currentVersion) return false;
    database.version = nextVersion;
    return true;
  },
  createPostgresBackup: async (id, songs, version, reason) => {
    if (database.version !== null && database.version !== version) return false;
    database.backups.unshift({ id, createdAt: new Date().toISOString(), reason, songCount: songs.length, version, songs });
    return true;
  },
  commitSongs: async (options) => {
    if (database.version !== null && database.version !== options.expectedVersion) return false;
    database.backups.unshift({
      id: options.backupId,
      createdAt: new Date().toISOString(),
      reason: options.reason,
      songCount: options.currentSongs.length,
      version: options.expectedVersion,
      songs: options.currentSongs,
    });
    database.backups = database.backups.slice(0, 30);
    database.trash.unshift(...(options.trashEntries || []));
    const remove = new Set(options.removeTrashIds || []);
    database.trash = database.trash.filter((item) => !remove.has(item.id)).slice(0, 500);
    database.songs = options.nextSongs;
    database.version = options.nextVersion;
    return true;
  },
};

const sourcePath = new URL('../netlify/functions/songs.mts', import.meta.url);
const source = (await readFile(sourcePath, 'utf8'))
  .replace("import { getStore } from '@netlify/blobs';", 'const getStore = globalThis.__naviTestGetStore;')
  .replace(
    /import \{\n  BackupSummary,[\s\S]*?\} from '\.\/postgres-store\.mts';/,
    `const {
      commitSongs,
      createPostgresBackup,
      emptyTrash,
      limits,
      loadBackup,
      loadBackupIndex,
      loadSongs,
      loadTrash,
      repairSongVersion,
    } = globalThis.__naviPostgresMock;`,
  );
const compiled = await transform(source, { loader: 'ts', format: 'esm', target: 'node24' });
const modulePath = join(tmpdir(), `navi-songs-safety-${randomUUID()}.mjs`);
await writeFile(modulePath, compiled.code, 'utf8');

try {
  const { default: handler } = await import(`file://${modulePath}`);
  const call = async (method, body, token = '', query = '') => {
    const headers = new Headers();
    if (body !== undefined) headers.set('Content-Type', 'application/json');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const response = await handler(new Request(`http://localhost/api/songs${query}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    }));
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };

  const empty = await call('GET');
  assert.equal(empty.status, 200);
  assert.equal(empty.body.songs, null);

  const login = await call('POST', {
    action: 'login',
    adminId: 'navi',
    password: 'test-only-password',
  });
  assert.equal(login.status, 200);
  assert.equal(typeof login.body.token, 'string');
  const token = login.body.token;

  const song = {
    id: 'safety-song-1',
    title: '안전성 테스트 곡',
    artist: 'NAVI',
    genre: 'K-POP',
    coverImage: 'https://example.com/cover.jpg',
  };
  const created = await call('PATCH', {
    upserts: [song],
    deletes: [],
    baseVersion: empty.body.version,
    reason: 'edit',
  }, token);
  assert.equal(created.status, 200);
  assert.equal(created.body.songs.length, 1);

  const afterCreateRecovery = await call('GET', undefined, token, '?admin=recovery');
  assert.equal(afterCreateRecovery.body.backups.length, 1);
  assert.equal(afterCreateRecovery.body.backups[0].songCount, 0);

  const deleted = await call('PATCH', {
    upserts: [],
    deletes: [song.id],
    baseVersion: created.body.version,
    reason: 'delete',
  }, token);
  assert.equal(deleted.status, 200);
  assert.equal(deleted.body.songs.length, 0);

  const afterDeleteRecovery = await call('GET', undefined, token, '?admin=recovery');
  assert.equal(afterDeleteRecovery.body.trash.length, 1);
  assert.equal(afterDeleteRecovery.body.trash[0].title, song.title);

  const trashRestored = await call('POST', {
    action: 'restore-trash',
    trashIds: [afterDeleteRecovery.body.trash[0].id],
    baseVersion: deleted.body.version,
  }, token);
  assert.equal(trashRestored.status, 200);
  assert.equal(trashRestored.body.songs.length, 1);

  const editedSong = { ...song, title: '수정된 안전성 테스트 곡' };
  const edited = await call('PATCH', {
    upserts: [editedSong],
    deletes: [],
    baseVersion: trashRestored.body.version,
    reason: 'edit',
  }, token);
  assert.equal(edited.status, 200);

  const beforeEditBackup = (await call('GET', undefined, token, '?admin=recovery')).body.backups[0];
  const backupRestored = await call('POST', {
    action: 'restore-backup',
    backupId: beforeEditBackup.id,
    baseVersion: edited.body.version,
  }, token);
  assert.equal(backupRestored.status, 200);
  assert.equal(backupRestored.body.songs[0].title, song.title);

  const autoRecovered = await call('GET');
  assert.equal(autoRecovered.status, 200);
  assert.equal(autoRecovered.body.songs[0].title, song.title);

  const manualBackup = await call('POST', {
    action: 'create-backup',
    baseVersion: autoRecovered.body.version,
  }, token);
  assert.equal(manualBackup.status, 200);
  assert.equal(manualBackup.body.backup.reason, 'manual');

  const deletedAgain = await call('PATCH', {
    upserts: [],
    deletes: [song.id],
    baseVersion: autoRecovered.body.version,
    reason: 'delete',
  }, token);
  assert.equal(deletedAgain.status, 200);
  assert.equal((await call('GET', undefined, token, '?admin=recovery')).body.trash.length, 1);

  const unauthorizedEmpty = await call('POST', { action: 'empty-trash', baseVersion: deletedAgain.body.version });
  assert.equal(unauthorizedEmpty.status, 401);

  const emptied = await call('POST', { action: 'empty-trash', baseVersion: deletedAgain.body.version }, token);
  assert.equal(emptied.status, 200);
  assert.equal(emptied.body.deletedCount, 1);
  assert.equal((await call('GET', undefined, token, '?admin=recovery')).body.trash.length, 0);

  console.log('Safety flow passed: PostgreSQL save, backup, trash restore, and protected bulk empty.');
} finally {
  await unlink(modulePath).catch(() => undefined);
  delete globalThis.__naviTestGetStore;
  delete globalThis.__naviPostgresMock;
}
