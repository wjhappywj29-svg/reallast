import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import {
  BackupSummary,
  SongRecord,
  TrashRecord,
  commitSongs,
  createManualBackup as createPostgresBackup,
  emptyTrash,
  limits,
  loadBackup,
  loadBackupIndex,
  loadSongs,
  loadTrash,
  repairSongVersion,
} from './postgres-store.mts';

const STORE_NAME = 'navi-songbook-data';
const COVER_PREFIX = 'covers/';
const MAX_BODY_SIZE = 6_000_000;
const MAX_COVER_SIZE = 2_500_000;
const MAX_SONGS = 5_000;
const MAX_CHANGES = 500;
const TOKEN_TTL_SECONDS = 8 * 60 * 60;

const json = (body: unknown, status = 200, extraHeaders: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Cache-Control': 'no-cache',
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });

const safeEqual = (left: string, right: string) => {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
};

const adminId = () => process.env.NAVI_ADMIN_ID || 'navi';
const adminPassword = () => process.env.NAVI_ADMIN_PASSWORD || '';
const credentialsAreConfigured = () => Boolean(adminPassword());

const hasValidCredentials = (id: string, password: string) =>
  credentialsAreConfigured() && safeEqual(id, adminId()) && safeEqual(password, adminPassword());

const signToken = (payload: string) =>
  createHmac('sha256', adminPassword()).update(payload).digest('base64url');

const createSessionToken = () => {
  const expiresAt = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;
  const payload = Buffer.from(JSON.stringify({ sub: adminId(), exp: expiresAt })).toString('base64url');
  return { token: `${payload}.${signToken(payload)}`, expiresAt };
};

const hasValidSession = (request: Request) => {
  const authorization = request.headers.get('authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  const [payload, signature] = token.split('.');
  if (!payload || !signature || !safeEqual(signature, signToken(payload))) return false;

  try {
    const value = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { sub?: string; exp?: number };
    return value.sub === adminId() && typeof value.exp === 'number' && value.exp > Date.now() / 1000;
  } catch {
    return false;
  }
};

const isSongArray = (value: unknown): value is SongRecord[] => {
  if (!Array.isArray(value) || value.length > MAX_SONGS) return false;
  return value.every((song) => {
    if (!song || typeof song !== 'object') return false;
    const record = song as SongRecord;
    return (
      typeof record.id === 'string' && record.id.length <= 200 &&
      typeof record.title === 'string' && record.title.length <= 500 &&
      typeof record.artist === 'string' && record.artist.length <= 500 &&
      typeof record.genre === 'string' && record.genre.length <= 100 &&
      (record.coverImage === undefined || typeof record.coverImage === 'string')
    );
  });
};

const canonicalize = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, item]) => item !== undefined)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, item]) => [key, canonicalize(item)]),
    );
  }
  return value;
};

const versionOf = (songs: unknown) =>
  createHash('sha256').update(JSON.stringify(canonicalize(songs ?? null))).digest('base64url');

const loadCurrentSongs = async (): Promise<SongRecord[] | null> => {
  const stored = await loadSongs();
  if (stored === null) return null;
  if (!isSongArray(stored.songs)) throw new Error('INVALID_STORED_DATA');

  const canonicalVersion = versionOf(stored.songs);
  if (stored.version !== canonicalVersion) {
    // PostgreSQL JSONB normalizes object key order. Older builds hashed the
    // pre-normalized JSON, so repair only the version marker; the songs are valid.
    await repairSongVersion(stored.version, canonicalVersion);
  }
  return stored.songs;
};

const parseDataImage = (value: string) => {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(value);
  if (!match) return null;
  const bytes = Buffer.from(match[2].replace(/\s/g, ''), 'base64');
  if (!bytes.length || bytes.length > MAX_COVER_SIZE) throw new Error('COVER_TOO_LARGE');
  return { contentType: match[1].toLowerCase(), bytes };
};

const normalizeCovers = async (songs: SongRecord[]) => {
  let changed = false;
  const store = getStore({ name: STORE_NAME, consistency: 'strong' });
  const normalized = await Promise.all(songs.map(async (song) => {
    const coverImage = typeof song.coverImage === 'string' ? song.coverImage : '';
    const image = parseDataImage(coverImage);
    if (!image) return song;

    const id = createHash('sha256').update(image.bytes).digest('hex');
    await store.set(`${COVER_PREFIX}${id}`, image.bytes, {
      metadata: { contentType: image.contentType },
    });
    changed = true;
    return { ...song, coverImage: `/api/song-cover?id=${id}` };
  }));
  return { changed, songs: normalized };
};

const summarizeSong = (song: SongRecord) => {
  const { lyrics: _lyrics, description: _description, audioFreqs: _audioFreqs, ...summary } = song;
  return summary;
};

const summarizeSongs = (songs: SongRecord[]) => songs.map(summarizeSong);

const makeTrashEntries = (currentSongs: SongRecord[], deletes: string[]): TrashRecord[] => {
  if (deletes.length === 0) return [];
  const deleteSet = new Set(deletes);
  const deletedSongs = currentSongs.filter((song) => deleteSet.has(song.id as string));
  if (deletedSongs.length === 0) return [];

  const deletedAt = new Date().toISOString();
  const stamp = Date.now();
  return deletedSongs.map((song, index) => ({
    id: `${stamp}-${index}-${createHash('sha256').update(String(song.id)).digest('hex').slice(0, 10)}`,
    deletedAt,
    song,
  }));
};

const saveWithBackup = async (
  currentSongs: SongRecord[],
  nextSongs: SongRecord[],
  expectedVersion: string,
  reason: string,
  trashEntries: TrashRecord[] = [],
  removeTrashIds: string[] = [],
) => commitSongs({
  expectedVersion,
  nextSongs,
  nextVersion: versionOf(nextSongs),
  backupId: `${Date.now()}-${randomUUID()}`,
  reason,
  currentSongs,
  trashEntries,
  removeTrashIds,
});

const trashSummary = (item: TrashRecord) => ({
  id: item.id,
  deletedAt: item.deletedAt,
  songId: item.song.id,
  title: item.song.title,
  artist: item.song.artist,
  genre: item.song.genre,
  coverImage: item.song.coverImage,
});

const requireConfiguredSession = (request: Request) => {
  if (!credentialsAreConfigured()) {
    return json({ error: 'Netlify에 NAVI_ADMIN_PASSWORD 환경변수를 먼저 설정해주세요.' }, 503);
  }
  if (!hasValidSession(request)) {
    return json({ error: '관리자 세션이 만료되었습니다. 다시 로그인해주세요.' }, 401);
  }
  return null;
};

const safeReason = (value: unknown, fallback: string) => {
  const allowed = new Set(['edit', 'delete', 'reset', 'csv-import', 'manual', 'cover-migration']);
  return typeof value === 'string' && allowed.has(value) ? value : fallback;
};

export default async (request: Request) => {
  try {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Headers': 'Authorization, Content-Type, If-None-Match',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, OPTIONS',
          'Access-Control-Allow-Origin': new URL(request.url).origin,
        },
      });
    }

    const url = new URL(request.url);

    if (request.method === 'GET') {
      if (url.searchParams.get('admin') === 'recovery') {
        const authError = requireConfiguredSession(request);
        if (authError) return authError;
        const [backups, trash, current] = await Promise.all([
          loadBackupIndex(),
          loadTrash(),
          loadCurrentSongs(),
        ]);
        return json({
          backups,
          trash: trash.map(trashSummary),
          currentVersion: versionOf(current),
          backupLimit: limits.backupLimit,
          trashRetentionDays: limits.trashRetentionDays,
        });
      }

      const stored = await loadCurrentSongs();
      if (stored === null) {
        const version = versionOf(null);
        return json({ songs: null, version }, 200, { ETag: `"${version}"` });
      }

      const normalized = await normalizeCovers(stored);
      if (normalized.changed) {
        await saveWithBackup(stored, normalized.songs, versionOf(stored), 'cover-migration');
      }
      const version = versionOf(normalized.songs);
      const etag = `"${version}"`;
      if (request.headers.get('if-none-match') === etag) {
        return new Response(null, { status: 304, headers: { ETag: etag, 'Cache-Control': 'no-cache' } });
      }
      const requestedId = url.searchParams.get('id');
      if (requestedId) {
        const song = normalized.songs.find((item) => item.id === requestedId);
        return song ? json({ song, version }, 200, { ETag: etag }) : json({ error: '곡을 찾을 수 없습니다.' }, 404);
      }
      return json({ songs: summarizeSongs(normalized.songs), version }, 200, { ETag: etag });
    }

    if (request.method === 'POST') {
      if (!credentialsAreConfigured()) {
        return json({ error: 'Netlify에 NAVI_ADMIN_PASSWORD 환경변수를 먼저 설정해주세요.' }, 503);
      }
      const bodyText = await request.text();
      if (bodyText.length > MAX_BODY_SIZE) return json({ error: '요청 크기가 너무 큽니다.' }, 413);
      const body = JSON.parse(bodyText) as {
        action?: string;
        adminId?: string;
        password?: string;
        backupId?: string;
        trashIds?: unknown;
        baseVersion?: string;
      };

      if (body.action === 'login') {
        if (!hasValidCredentials(body.adminId || '', body.password || '')) {
          return json({ error: '아이디 또는 비밀번호(Key)가 올바르지 않습니다.' }, 401);
        }
        return json({ authenticated: true, ...createSessionToken() });
      }

      const authError = requireConfiguredSession(request);
      if (authError) return authError;

      const loadedCurrent = await loadCurrentSongs();
      const current = loadedCurrent ?? [];
      const currentVersion = versionOf(loadedCurrent);
      if (body.baseVersion && body.baseVersion !== currentVersion) {
        return json({ error: '다른 변경사항이 먼저 저장되었습니다. 복구 목록을 새로고침 후 다시 시도해주세요.', version: currentVersion }, 409);
      }

      if (body.action === 'create-backup') {
        const createdAt = new Date().toISOString();
        const backup: BackupSummary = {
          id: `${Date.now()}-${randomUUID()}`,
          createdAt,
          reason: 'manual',
          songCount: current.length,
          version: currentVersion,
        };
        const saved = await createPostgresBackup(backup.id, current, currentVersion, 'manual');
        if (!saved) return json({ error: '다른 변경사항이 먼저 저장되었습니다. 다시 시도해주세요.' }, 409);
        return json({ saved: true, backup, version: currentVersion });
      }

      if (body.action === 'restore-backup') {
        const backup = await loadBackup(body.backupId || '');
        if (!backup) return json({ error: '선택한 백업을 찾을 수 없습니다.' }, 404);
        const normalized = await normalizeCovers(backup.songs);
        const saved = await saveWithBackup(current, normalized.songs, currentVersion, 'manual');
        if (!saved) return json({ error: '다른 변경사항이 먼저 저장되었습니다. 다시 시도해주세요.' }, 409);
        const version = versionOf(normalized.songs);
        return json({ restored: true, songs: summarizeSongs(normalized.songs), version });
      }

      if (body.action === 'restore-trash') {
        if (!Array.isArray(body.trashIds) || body.trashIds.length === 0 || body.trashIds.length > MAX_CHANGES ||
          !body.trashIds.every((id) => typeof id === 'string')) {
          return json({ error: '복원할 휴지통 항목이 올바르지 않습니다.' }, 400);
        }
        const trash = await loadTrash();
        const requested = new Set(body.trashIds as string[]);
        const restoring = trash.filter((item) => requested.has(item.id));
        if (restoring.length !== requested.size) return json({ error: '일부 휴지통 항목을 찾을 수 없습니다.' }, 404);

        const currentIds = new Set(current.map((song) => song.id as string));
        const duplicated = restoring.find((item) => currentIds.has(item.song.id as string));
        if (duplicated) {
          return json({ error: `'${duplicated.song.title}' 곡과 같은 ID의 곡이 이미 있어 자동으로 덮어쓰지 않았습니다.` }, 409);
        }

        const restoredSongs = restoring.map((item) => item.song);
        const normalized = await normalizeCovers(restoredSongs);
        const nextSongs = [...current, ...normalized.songs];
        if (nextSongs.length > MAX_SONGS) return json({ error: '저장 가능한 최대 곡 수를 초과했습니다.' }, 413);

        const saved = await saveWithBackup(current, nextSongs, currentVersion, 'manual', [], [...requested]);
        if (!saved) return json({ error: '다른 변경사항이 먼저 저장되었습니다. 다시 시도해주세요.' }, 409);
        const version = versionOf(nextSongs);
        return json({ restored: true, songs: summarizeSongs(nextSongs), version });
      }

      if (body.action === 'empty-trash') {
        const deletedCount = await emptyTrash();
        return json({ emptied: true, deletedCount, version: currentVersion });
      }

      return json({ error: '지원하지 않는 요청입니다.' }, 400);
    }

    if (request.method === 'PUT') {
      const authError = requireConfiguredSession(request);
      if (authError) return authError;

      const bodyText = await request.text();
      if (bodyText.length > MAX_BODY_SIZE) return json({ error: '곡 데이터가 저장 가능한 크기를 초과했습니다.' }, 413);
      const body = JSON.parse(bodyText) as { songs?: unknown; baseVersion?: string; reason?: string };
      if (!isSongArray(body.songs)) return json({ error: '곡 데이터 형식이 올바르지 않습니다.' }, 400);

      const loadedCurrent = await loadCurrentSongs();
      const current = loadedCurrent ?? [];
      const currentVersion = versionOf(loadedCurrent);
      if (body.baseVersion && body.baseVersion !== currentVersion) {
        return json({ error: '다른 관리자가 먼저 수정했습니다. 새로고침 후 다시 시도해주세요.', version: currentVersion }, 409);
      }

      const normalized = await normalizeCovers(body.songs);
      const saved = await saveWithBackup(current, normalized.songs, currentVersion, safeReason(body.reason, 'edit'));
      if (!saved) return json({ error: '다른 관리자가 먼저 수정했습니다. 새로고침 후 다시 시도해주세요.' }, 409);
      const version = versionOf(normalized.songs);
      return json({ saved: true, count: normalized.songs.length, songs: summarizeSongs(normalized.songs), version });
    }

    if (request.method === 'PATCH') {
      const authError = requireConfiguredSession(request);
      if (authError) return authError;

      const bodyText = await request.text();
      if (bodyText.length > MAX_BODY_SIZE) return json({ error: '변경 데이터가 저장 가능한 크기를 초과했습니다.' }, 413);
      const body = JSON.parse(bodyText) as { upserts?: unknown; deletes?: unknown; baseVersion?: string; reason?: string };
      const upserts = body.upserts ?? [];
      const deletes = body.deletes ?? [];
      if (!isSongArray(upserts) || upserts.length > MAX_CHANGES) return json({ error: '수정할 곡 데이터 형식이 올바르지 않습니다.' }, 400);
      if (!Array.isArray(deletes) || deletes.length > MAX_CHANGES || !deletes.every((id) => typeof id === 'string')) {
        return json({ error: '삭제할 곡 데이터 형식이 올바르지 않습니다.' }, 400);
      }

      const loadedCurrent = await loadCurrentSongs();
      const currentSongs = loadedCurrent ?? [];
      const currentVersion = versionOf(loadedCurrent);
      if (body.baseVersion && body.baseVersion !== currentVersion) {
        return json({ error: '다른 관리자가 먼저 수정했습니다. 새로고침 후 다시 시도해주세요.', version: currentVersion }, 409);
      }

      const normalized = await normalizeCovers(upserts);
      const deleteSet = new Set(deletes as string[]);
      const currentMap = new Map(currentSongs.map((song) => [song.id as string, song]));
      const upsertMap = new Map(normalized.songs.map((song) => {
        const id = song.id as string;
        return [id, { ...(currentMap.get(id) || {}), ...song }];
      }));
      const nextSongs = currentSongs
        .filter((song) => !deleteSet.has(song.id as string) && !upsertMap.has(song.id as string));
      for (const song of upsertMap.values()) nextSongs.push(song);
      if (nextSongs.length > MAX_SONGS) return json({ error: '저장 가능한 최대 곡 수를 초과했습니다.' }, 413);

      const defaultReason = deletes.length > 0 && upserts.length === 0 ? 'delete' : 'edit';
      const saved = await saveWithBackup(
        currentSongs,
        nextSongs,
        currentVersion,
        safeReason(body.reason, defaultReason),
        makeTrashEntries(currentSongs, deletes as string[]),
      );
      if (!saved) return json({ error: '다른 관리자가 먼저 수정했습니다. 새로고침 후 다시 시도해주세요.' }, 409);
      const version = versionOf(nextSongs);
      return json({ saved: true, count: nextSongs.length, songs: summarizeSongs(nextSongs), version });
    }

    return json({ error: '지원하지 않는 요청 방식입니다.' }, 405, { Allow: 'GET, POST, PUT, PATCH, OPTIONS' });
  } catch (error) {
    if (error instanceof SyntaxError) return json({ error: '요청 데이터가 올바른 JSON 형식이 아닙니다.' }, 400);
    if (error instanceof Error && error.message === 'DATABASE_NOT_CONFIGURED') {
      return json({ error: 'Netlify에 DATABASE_URL PostgreSQL 연결 정보를 먼저 설정해주세요.' }, 503);
    }
    if (error instanceof Error && error.message === 'COVER_TOO_LARGE') {
      return json({ error: '앨범아트는 한 장당 2.5MB 이하여야 합니다.' }, 413);
    }
    if (error instanceof Error && error.message === 'INVALID_STORED_DATA') {
      return json({ error: '공용 곡 데이터와 백업이 모두 손상되어 자동 복구하지 못했습니다.' }, 500);
    }
    console.error('NAVI song database error:', error);
    return json({ error: '공용 곡 데이터를 처리하지 못했습니다. 잠시 후 다시 시도해주세요.' }, 500);
  }
};

export const config = { path: '/api/songs' };
