import { Song } from '../types';
import coverMoonImg from '../assets/images/navi_cover_moon_1786348320786.jpg';
import butterflyHeroImg from '../assets/images/navi_butterfly_hero_1786348300182.jpg';

const API_PATH = '/api/songs';
const ADMIN_SESSION_KEY = 'navi_admin_session_v2';
const MOON_ASSET_MARKER = 'asset:navi-cover-moon';
const BUTTERFLY_ASSET_MARKER = 'asset:navi-butterfly-hero';
const REQUEST_TIMEOUT_MS = 12_000;

export interface AdminCredentials { adminId: string; password: string }
export interface AdminSession { adminId: string; token: string; expiresAt: number }
export interface SharedSongsResult { songs: Song[] | null; version: string }
export interface BackupSummary {
  id: string;
  createdAt: string;
  reason: string;
  songCount: number;
  version: string;
}
export interface TrashSummary {
  id: string;
  deletedAt: string;
  songId: string;
  title: string;
  artist: string;
  genre: string;
  coverImage: string;
}
export interface RecoveryState {
  backups: BackupSummary[];
  trash: TrashSummary[];
  currentVersion: string;
  backupLimit: number;
  trashRetentionDays: number;
}

export class SongDatabaseError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'SongDatabaseError';
    this.status = status;
  }
}

const readErrorMessage = async (response: Response) => {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error || '공용 곡 데이터 요청에 실패했습니다.';
  } catch {
    return '공용 곡 데이터 요청에 실패했습니다.';
  }
};

const request = async (input: RequestInfo, init: RequestInit, retries = 0): Promise<Response> => {
  for (let attempt = 0; ; attempt += 1) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(input, { ...init, signal: controller.signal });
      if (response.status >= 500 && attempt < retries) continue;
      return response;
    } catch (error) {
      if (attempt >= retries) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          throw new SongDatabaseError('서버 응답 시간이 초과되었습니다. 잠시 후 다시 시도해주세요.', 408);
        }
        throw error;
      }
    } finally {
      window.clearTimeout(timeout);
    }
  }
};

const decodeCoverImage = (coverImage: string) => {
  if (coverImage === MOON_ASSET_MARKER || coverImage.includes('navi_cover_moon_1786348320786')) return coverMoonImg;
  if (coverImage === BUTTERFLY_ASSET_MARKER || coverImage.includes('navi_butterfly_hero_1786348300182')) return butterflyHeroImg;
  return coverImage;
};

const encodeCoverImage = (coverImage: string) => {
  if (coverImage === coverMoonImg || coverImage.includes('navi_cover_moon_1786348320786')) return MOON_ASSET_MARKER;
  if (coverImage === butterflyHeroImg || coverImage.includes('navi_butterfly_hero_1786348300182')) return BUTTERFLY_ASSET_MARKER;
  return coverImage;
};

export const hydrateSongs = (songs: Song[]) => songs.map((song) => ({
  ...song,
  coverImage: decodeCoverImage(song.coverImage || ''),
}));
const serializeSongs = (songs: Song[]) => songs.map((song) => ({ ...song, coverImage: encodeCoverImage(song.coverImage || '') }));

export const loadSharedSongs = async (): Promise<SharedSongsResult> => {
  const response = await request(API_PATH, { method: 'GET', headers: { Accept: 'application/json' }, cache: 'no-cache' }, 2);
  if (!response.ok) throw new SongDatabaseError(await readErrorMessage(response), response.status);
  const body = (await response.json()) as { songs: Song[] | null; version?: string };
  return {
    songs: Array.isArray(body.songs) ? hydrateSongs(body.songs) : null,
    version: body.version || '',
  };
};

export const loadSongDetail = async (id: string): Promise<Song> => {
  const response = await request(`${API_PATH}?id=${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-cache',
  }, 2);
  if (!response.ok) throw new SongDatabaseError(await readErrorMessage(response), response.status);
  const body = (await response.json()) as { song?: Song };
  if (!body.song) throw new SongDatabaseError('곡 상세정보를 찾을 수 없습니다.', 404);
  return hydrateSongs([body.song])[0];
};

export const verifyAdminCredentials = async (credentials: AdminCredentials): Promise<AdminSession> => {
  const response = await request(API_PATH, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'login', ...credentials }),
  });
  if (!response.ok) throw new SongDatabaseError(await readErrorMessage(response), response.status);
  const body = (await response.json()) as { token?: string; expiresAt?: number };
  if (!body.token || !body.expiresAt) throw new SongDatabaseError('관리자 세션을 만들지 못했습니다.', 500);
  return { adminId: credentials.adminId, token: body.token, expiresAt: body.expiresAt };
};

export const saveSongChanges = async (
  upserts: Song[],
  deletes: string[],
  session: AdminSession,
  baseVersion: string,
  reason: 'edit' | 'delete' | 'reset' | 'csv-import' = 'edit',
) => {
  const response = await request(API_PATH, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
    body: JSON.stringify({ upserts: serializeSongs(upserts), deletes, baseVersion, reason }),
  }, 1);
  if (!response.ok) throw new SongDatabaseError(await readErrorMessage(response), response.status);
  const body = (await response.json()) as { songs?: Song[]; version?: string };
  return { songs: body.songs ? hydrateSongs(body.songs) : [], version: body.version || baseVersion };
};

const recoveryRequest = async (
  session: AdminSession,
  body: Record<string, unknown>,
) => {
  const response = await request(API_PATH, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
    body: JSON.stringify(body),
  }, 1);
  if (!response.ok) throw new SongDatabaseError(await readErrorMessage(response), response.status);
  return response;
};

export const loadRecoveryState = async (session: AdminSession): Promise<RecoveryState> => {
  const response = await request(`${API_PATH}?admin=recovery`, {
    method: 'GET',
    headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
    cache: 'no-cache',
  }, 1);
  if (!response.ok) throw new SongDatabaseError(await readErrorMessage(response), response.status);
  return (await response.json()) as RecoveryState;
};

export const createManualBackup = async (session: AdminSession, baseVersion: string) => {
  const response = await recoveryRequest(session, { action: 'create-backup', baseVersion });
  return (await response.json()) as { backup: BackupSummary; version: string };
};

export const restoreSongBackup = async (backupId: string, session: AdminSession, baseVersion: string) => {
  const response = await recoveryRequest(session, { action: 'restore-backup', backupId, baseVersion });
  const body = (await response.json()) as { songs?: Song[]; version?: string };
  return { songs: body.songs ? hydrateSongs(body.songs) : [], version: body.version || baseVersion };
};

export const restoreDeletedSongs = async (trashIds: string[], session: AdminSession, baseVersion: string) => {
  const response = await recoveryRequest(session, { action: 'restore-trash', trashIds, baseVersion });
  const body = (await response.json()) as { songs?: Song[]; version?: string };
  return { songs: body.songs ? hydrateSongs(body.songs) : [], version: body.version || baseVersion };
};

export const emptyDeletedSongsTrash = async (session: AdminSession, baseVersion: string) => {
  const response = await recoveryRequest(session, { action: 'empty-trash', baseVersion });
  return (await response.json()) as { emptied: boolean; deletedCount: number; version: string };
};

export const getStoredAdminSession = (): AdminSession | null => {
  try {
    const stored = sessionStorage.getItem(ADMIN_SESSION_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as Partial<AdminSession>;
    if (typeof parsed.adminId !== 'string' || typeof parsed.token !== 'string' || typeof parsed.expiresAt !== 'number') return null;
    if (parsed.expiresAt <= Date.now() / 1000) {
      clearStoredAdminSession();
      return null;
    }
    return parsed as AdminSession;
  } catch { return null; }
};

export const storeAdminSession = (session: AdminSession) => sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
export const clearStoredAdminSession = () => {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  sessionStorage.removeItem('navi_admin_credentials_v1');
  sessionStorage.removeItem('navi_admin_authenticated');
};
