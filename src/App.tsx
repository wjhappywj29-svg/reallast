import React, { useState, useEffect, useRef } from 'react';
import { NavTab, Song } from './types';
import { INITIAL_SONGS } from './data/songs';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { SongList } from './components/SongList';
import { SongDetailModal } from './components/SongDetailModal';
import { NaviScope } from './components/NaviScope';
import { SongbookView } from './components/SongbookView';
import { AdminView } from './components/AdminView';
import {
  AdminSession,
  RecoveryState,
  SongDatabaseError,
  clearStoredAdminSession,
  createManualBackup,
  emptyDeletedSongsTrash,
  getStoredAdminSession,
  hydrateSongs,
  loadRecoveryState,
  loadSharedSongs,
  loadSongDetail,
  restoreDeletedSongs,
  restoreSongBackup,
  saveSongChanges,
} from './services/songDatabase';

const STORAGE_KEY_SONGS = 'navi_songs_v2';

const loadLocalSongs = () => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = localStorage.getItem(STORAGE_KEY_SONGS);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return hydrateSongs(parsed as Song[]);
        }
      }
    }
  } catch (error) {
    console.error('Failed to load locally saved songs:', error);
  }
  return INITIAL_SONGS;
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('HOME');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Start with this browser's existing edits. The shared database replaces this
  // after it has been initialized, or receives it on the first admin login.
  const [songs, setSongs] = useState<Song[]>(loadLocalSongs);

  const [currentSong, setCurrentSong] = useState<Song | null>(() => songs[0] || null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [detailSong, setDetailSong] = useState<Song | null>(null);

  const [databaseReady, setDatabaseReady] = useState(false);
  const [databaseError, setDatabaseError] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [adminSession, setAdminSession] = useState<AdminSession | null>(getStoredAdminSession);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const databaseVersion = useRef('');
  const databaseWasEmpty = useRef(false);
  const dirty = useRef(false);
  const pendingUpserts = useRef<Map<string, Song>>(new Map());
  const pendingDeletes = useRef<Set<string>>(new Set());
  const pendingReason = useRef<'edit' | 'delete' | 'reset' | 'csv-import'>('edit');
  const editRevision = useRef(0);
  const [saveGeneration, setSaveGeneration] = useState(0);

  // Load the shared song list for every visitor.
  useEffect(() => {
    let cancelled = false;

    loadSharedSongs()
      .then(({ songs: sharedSongs, version }) => {
        if (cancelled) return;

        databaseVersion.current = version;
        databaseWasEmpty.current = sharedSongs === null;

        if (sharedSongs !== null) {
          setSongs(sharedSongs);
          setCurrentSong((current) =>
            sharedSongs.find((song) => song.id === current?.id) || sharedSongs[0] || null
          );
          setDetailSong((detail) =>
            detail ? sharedSongs.find((song) => song.id === detail.id) || null : null
          );
        }

        setDatabaseError(null);
        setDatabaseReady(true);
      })
      .catch((error) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : '공용 곡 목록을 불러오지 못했습니다.';
        setDatabaseError(message);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Keep a local recovery copy and migrate legacy localStorage edits.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SONGS, JSON.stringify(songs));
    } catch (error) {
      console.error('Failed to save a local recovery copy:', error);
    }
  }, [songs]);

  // Merge rapid edits into one write. This prevents key batch edits and typing
  // from sending the entire collection repeatedly.
  useEffect(() => {
    if (!databaseReady || !adminSession || !dirty.current) return;

    const session = adminSession;
    const revision = editRevision.current;
    const timer = window.setTimeout(() => {
      setSyncState('saving');
      setDatabaseError(null);

      saveQueue.current = saveQueue.current
        .catch(() => undefined)
        .then(async () => {
          const upserts: Song[] = Array.from(pendingUpserts.current.values()) as Song[];
          const deletes: string[] = Array.from(pendingDeletes.current.values()) as string[];
          if (upserts.length === 0 && deletes.length === 0) return;
          const result = await saveSongChanges(
            upserts,
            deletes,
            session,
            databaseVersion.current,
            pendingReason.current,
          );
          databaseVersion.current = result.version;
          if (editRevision.current === revision) {
            dirty.current = false;
            pendingUpserts.current.clear();
            pendingDeletes.current.clear();
            pendingReason.current = 'edit';
            setSongs(result.songs);
          }
        })
        .then(() => setSyncState('saved'))
        .catch((error) => {
          const message = error instanceof Error ? error.message : '변경사항을 공용 데이터에 저장하지 못했습니다.';
          setDatabaseError(message);
          setSyncState('error');
          if (error instanceof SongDatabaseError && error.status === 401) {
            clearStoredAdminSession();
            setAdminSession(null);
          }
        });
    }, 800);

    return () => window.clearTimeout(timer);
  }, [songs, databaseReady, adminSession, saveGeneration]);

  const markEdited = (
    upserts: Song[] = [],
    deletes: string[] = [],
    reason: 'edit' | 'delete' | 'reset' | 'csv-import' = 'edit',
  ) => {
    for (const song of upserts) {
      pendingDeletes.current.delete(song.id);
      pendingUpserts.current.set(song.id, song);
    }
    for (const id of deletes) {
      pendingUpserts.current.delete(id);
      pendingDeletes.current.add(id);
    }
    if (reason === 'reset' || pendingReason.current !== 'reset') {
      pendingReason.current = reason;
    }
    dirty.current = true;
    editRevision.current += 1;
    setSaveGeneration((value) => value + 1);
  };

  // Admin song handlers
  const handleAddSong = (newSong: Song) => {
    setSongs((prev) => [newSong, ...prev]);
    markEdited([newSong]);
  };

  const handleUpdateSong = (updatedSong: Song) => {
    setSongs((prev) => prev.map((s) => (s.id === updatedSong.id ? updatedSong : s)));
    markEdited([updatedSong]);
    if (currentSong?.id === updatedSong.id) {
      setCurrentSong(updatedSong);
    }
    if (detailSong?.id === updatedSong.id) {
      setDetailSong(updatedSong);
    }
  };

  const handleDeleteSong = (songId: string) => {
    setSongs((prev) => prev.filter((s) => s.id !== songId));
    markEdited([], [songId], 'delete');
    if (currentSong?.id === songId) {
      setCurrentSong(null);
      setIsPlaying(false);
    }
    if (detailSong?.id === songId) {
      setDetailSong(null);
    }
  };

  const handleResetSongs = () => {
    const initialIds = new Set(INITIAL_SONGS.map((song) => song.id));
    const deletedIds = songs.filter((song) => !initialIds.has(song.id)).map((song) => song.id);
    setSongs(INITIAL_SONGS);
    markEdited(INITIAL_SONGS, deletedIds, 'reset');
  };

  const requireRecoverySession = () => {
    if (!adminSession) throw new SongDatabaseError('관리자 로그인이 필요합니다.', 401);
    if (!databaseReady) throw new SongDatabaseError('공용 데이터 연결이 준비되지 않았습니다.', 503);
    if (dirty.current || syncState === 'saving') {
      throw new SongDatabaseError('현재 변경사항 저장이 끝난 뒤 다시 시도해주세요.', 409);
    }
    return adminSession;
  };

  const applyRecoveredSongs = (result: { songs: Song[]; version: string }) => {
    dirty.current = false;
    pendingUpserts.current.clear();
    pendingDeletes.current.clear();
    pendingReason.current = 'edit';
    editRevision.current += 1;
    databaseVersion.current = result.version;
    setSongs(result.songs);
    setCurrentSong((current) =>
      result.songs.find((song) => song.id === current?.id) || result.songs[0] || null
    );
    setDetailSong(null);
    setSaveGeneration((value) => value + 1);
  };

  const handleLoadRecovery = async (): Promise<RecoveryState> => {
    const session = requireRecoverySession();
    const state = await loadRecoveryState(session);
    if (state.currentVersion !== databaseVersion.current) {
      throw new SongDatabaseError('다른 변경사항이 저장되었습니다. 페이지를 새로고침한 뒤 복구해주세요.', 409);
    }
    return state;
  };

  const handleCreateBackup = async () => {
    const session = requireRecoverySession();
    await createManualBackup(session, databaseVersion.current);
  };

  const handleRestoreBackup = async (backupId: string) => {
    const session = requireRecoverySession();
    setSyncState('saving');
    setDatabaseError(null);
    try {
      const result = await restoreSongBackup(backupId, session, databaseVersion.current);
      applyRecoveredSongs(result);
      setSyncState('saved');
    } catch (error) {
      const message = error instanceof Error ? error.message : '백업을 복원하지 못했습니다.';
      setDatabaseError(message);
      setSyncState('error');
      throw error;
    }
  };

  const handleRestoreTrash = async (trashIds: string[]) => {
    const session = requireRecoverySession();
    setSyncState('saving');
    setDatabaseError(null);
    try {
      const result = await restoreDeletedSongs(trashIds, session, databaseVersion.current);
      applyRecoveredSongs(result);
      setSyncState('saved');
    } catch (error) {
      const message = error instanceof Error ? error.message : '삭제된 곡을 복원하지 못했습니다.';
      setDatabaseError(message);
      setSyncState('error');
      throw error;
    }
  };

  const handleEmptyTrash = async () => {
    const session = requireRecoverySession();
    setDatabaseError(null);
    try {
      await emptyDeletedSongsTrash(session, databaseVersion.current);
    } catch (error) {
      const message = error instanceof Error ? error.message : '휴지통을 비우지 못했습니다.';
      setDatabaseError(message);
      if (error instanceof SongDatabaseError && error.status === 401) {
        clearStoredAdminSession();
        setAdminSession(null);
      }
      throw error;
    }
  };

  const handleOpenDetail = async (song: Song) => {
    try {
      const detail = await loadSongDetail(song.id);
      setDetailSong(detail);
    } catch (error) {
      setDatabaseError(error instanceof Error ? error.message : '곡 상세정보를 불러오지 못했습니다.');
    }
  };

  // Sync theme class to html element
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Audio Play / Pause toggle
  const handlePlayToggle = (song: Song) => {
    if (currentSong?.id === song.id) {
      setIsPlaying(!isPlaying);
    } else {
      setCurrentSong(song);
      setIsPlaying(true);
    }
  };

  return (
    <div className="min-h-screen dark:bg-[#050505] dark:text-white bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-[#bef264] selection:text-black transition-colors duration-300">
      {/* Navigation Header */}
      <Navbar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Main Container View */}
      <main className="flex-1 flex flex-col">
        {activeTab === 'HOME' && (
          <Hero />
        )}

        {activeTab === 'SONGBOOK' && (
          <SongbookView
            songs={songs}
            onOpenDetail={handleOpenDetail}
            onPlaySong={(song) => handlePlayToggle(song)}
          />
        )}

        {activeTab === 'ABOUT' && (
          <NaviScope
            songs={songs}
            onPlaySong={(song) => {
              setCurrentSong(song);
              setIsPlaying(true);
            }}
          />
        )}

        {activeTab === 'ADMIN' && (
          <AdminView
            songs={songs}
            onAddSong={handleAddSong}
            onUpdateSong={handleUpdateSong}
            onDeleteSong={handleDeleteSong}
            onResetSongs={handleResetSongs}
            onLoadRecovery={handleLoadRecovery}
            onCreateBackup={handleCreateBackup}
            onRestoreBackup={handleRestoreBackup}
            onRestoreTrash={handleRestoreTrash}
            onEmptyTrash={handleEmptyTrash}
            onAuthenticated={(credentials) => {
              setDatabaseError(null);
              setAdminSession(credentials);
              if (databaseWasEmpty.current) markEdited(songs);
            }}
            onLoggedOut={() => setAdminSession(null)}
            syncState={syncState}
            syncError={databaseError}
          />
        )}
      </main>

      {/* Modals */}
      <SongDetailModal
        song={detailSong}
        onClose={() => setDetailSong(null)}
      />

      {activeTab !== 'ADMIN' && databaseError && (
        <div className="fixed bottom-5 left-1/2 z-50 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-2xl border border-red-500/30 bg-red-950/95 px-5 py-3 text-xs font-bold text-red-200 shadow-2xl">
          <span>저장된 목록을 표시 중입니다. 공용 노래책 연결 오류: {databaseError}</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="shrink-0 rounded-lg border border-red-300/30 px-3 py-1.5 hover:bg-red-300/10"
          >
            다시 시도
          </button>
        </div>
      )}


    </div>
  );
}
