import React, { useState } from 'react';
import { Song, Genre } from '../types';
import cover1Img from '../assets/images/cover_1_anime_railroad_1786385510754.jpg';
import cover2Img from '../assets/images/cover_2_paper_boat_1786385528067.jpg';
import cover3Img from '../assets/images/cover_3_pastel_arches_1786385543188.jpg';
import cover4Img from '../assets/images/cover_4_concert_stage_1786385558202.jpg';
import cover5Img from '../assets/images/cover_5_glass_butterfly_1786385582917.jpg';
import {
  AdminSession,
  RecoveryState,
  clearStoredAdminSession,
  getStoredAdminSession,
  loadSongDetail,
  storeAdminSession,
  verifyAdminCredentials,
} from '../services/songDatabase';
import { 
  ShieldCheck, 
  Lock, 
  User, 
  Plus, 
  Edit3, 
  Trash2, 
  Save, 
  X, 
  Search, 
  LogOut, 
  Music, 
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Eye,
  Sparkles,
  Key,
  ArrowUp,
  ArrowDown,
  SlidersHorizontal,
  RefreshCw,
  Check,
  Sliders,
  Upload,
  ArchiveRestore,
  DatabaseBackup,
  History
} from 'lucide-react';
import { SafeImage } from './SafeImage';

interface AdminViewProps {
  songs: Song[];
  onAddSong: (newSong: Song) => void;
  onUpdateSong: (updatedSong: Song) => void;
  onDeleteSong: (songId: string) => void;
  onResetSongs: () => void;
  onLoadRecovery: () => Promise<RecoveryState>;
  onCreateBackup: () => Promise<void>;
  onRestoreBackup: (backupId: string) => Promise<void>;
  onRestoreTrash: (trashIds: string[]) => Promise<void>;
  onEmptyTrash: () => Promise<void>;
  onAuthenticated: (session: AdminSession) => void;
  onLoggedOut: () => void;
  syncState: 'idle' | 'saving' | 'saved' | 'error';
  syncError: string | null;
}

const COVER_PRESETS = [
  { label: '1', url: cover1Img },
  { label: '2', url: cover2Img },
  { label: '3', url: cover3Img },
  { label: '4', url: cover4Img },
  { label: '5', url: cover5Img },
];

const ALL_KEYS = [
  'C Major',
  'D♭ Major',
  'D Major',
  'E♭ Major',
  'E Major',
  'F Major',
  'F♯ Major',
  'G Major',
  'A♭ Major',
  'A Major',
  'B♭ Major',
  'B Major',
  'C minor',
  'C♯ minor',
  'D minor',
  'E♭ minor',
  'E minor',
  'F minor',
  'F♯ minor',
  'G minor',
  'G♯ minor',
  'A minor',
  'B♭ minor',
  'B minor',
];

const MAJOR_KEYS = [
  'C Major', 'D♭ Major', 'D Major', 'E♭ Major', 'E Major', 'F Major', 'F♯ Major', 'G Major', 'A♭ Major', 'A Major', 'B♭ Major', 'B Major'
];
const MINOR_KEYS = [
  'C minor', 'C♯ minor', 'D minor', 'E♭ minor', 'E minor', 'F minor', 'F♯ minor', 'G minor', 'G♯ minor', 'A minor', 'B♭ minor', 'B minor'
];

const BACKUP_REASON_LABELS: Record<string, string> = {
  edit: '곡 정보 수정 전',
  delete: '곡 삭제 전',
  reset: '전체 초기화 전',
  'csv-import': 'CSV 등록 전',
  manual: '수동/복원 전',
  'cover-migration': '앨범아트 이전 전',
};

const parseCsv = (text: string) => {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"' && quoted && text[index + 1] === '"') {
      field += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      row.push(field.trim());
      field = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[index + 1] === '\n') index += 1;
      row.push(field.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
};

const shiftMusicalKey = (currentKey: string, semitones: number): string => {
  if (!currentKey || !currentKey.trim()) return '';
  const isMinor = currentKey.toLowerCase().includes('minor');
  const scale = isMinor ? MINOR_KEYS : MAJOR_KEYS;
  
  let matchIndex = scale.findIndex(
    (k) => k.toLowerCase() === currentKey.trim().toLowerCase()
  );
  if (matchIndex === -1) {
    matchIndex = 0;
  }
  
  const newIndex = (matchIndex + semitones + scale.length) % scale.length;
  return scale[newIndex];
};

export const AdminView: React.FC<AdminViewProps> = ({
  songs,
  onAddSong,
  onUpdateSong,
  onDeleteSong,
  onResetSongs,
  onLoadRecovery,
  onCreateBackup,
  onRestoreBackup,
  onRestoreTrash,
  onEmptyTrash,
  onAuthenticated,
  onLoggedOut,
  syncState,
  syncError,
}) => {
  // Sub Tab Navigation State: 'songs' | 'recovery' | 'securityKey'
  const [adminSubTab, setAdminSubTab] = useState<'songs' | 'recovery' | 'securityKey'>('songs');

  // Auth state
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => getStoredAdminSession() !== null);
  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Song filter & search in Admin
  const [search, setSearch] = useState('');
  const [genreFilter, setGenreFilter] = useState<Genre>('ALL');

  // Key search in Form Modal
  const [keyModalSearch, setKeyModalSearch] = useState('');
  const [isKeyDropdownOpen, setIsKeyDropdownOpen] = useState(false);

  // Form Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);

  // Delete Confirmation Modal State
  const [songToDelete, setSongToDelete] = useState<Song | null>(null);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  // Backup & trash recovery state
  const [recoveryState, setRecoveryState] = useState<RecoveryState | null>(null);
  const [isRecoveryLoading, setIsRecoveryLoading] = useState(false);
  const [recoveryAction, setRecoveryAction] = useState<string | null>(null);

  // Notification Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form Fields
  const [formData, setFormData] = useState<{
    title: string;
    artist: string;
    genre: Genre;
    coverImage: string;
    duration: string;
    releaseDate: string;
    description: string;
    lyrics: string;
    bpm: number;
    key: string;
    isOriginal: boolean;
  }>({
    title: '',
    artist: 'NAVI',
    genre: 'ORIGINAL',
    coverImage: COVER_PRESETS[0].url,
    duration: '03:30',
    releaseDate: new Date().toISOString().split('T')[0],
    description: '',
    lyrics: '',
    bpm: 100,
    key: '',
    isOriginal: false,
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Resize uploads before saving. Large base64 images were the main cause of
  // slow database responses in older deployments.
  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      showToast('JPG, JPEG, PNG 형식의 이미지 파일만 업로드할 수 있습니다.');
      return;
    }

    if (file.size > 8_000_000) {
      showToast('원본 이미지는 8MB 이하만 업로드할 수 있습니다.');
      return;
    }

    const sourceUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const maxSide = 1200;
      const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        URL.revokeObjectURL(sourceUrl);
        showToast('이미지를 처리하지 못했습니다.');
        return;
      }
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const result = canvas.toDataURL('image/jpeg', 0.84);
      URL.revokeObjectURL(sourceUrl);
      setFormData((prev) => ({ ...prev, coverImage: result }));
      showToast('앨범아트가 웹용으로 최적화되어 업로드되었습니다.');
    };
    image.onerror = () => {
      URL.revokeObjectURL(sourceUrl);
      showToast('이미지 파일을 읽지 못했습니다.');
    };
    image.src = sourceUrl;
  };

  const handleCsvImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 2_000_000) {
      showToast('CSV 파일은 2MB 이하만 등록할 수 있습니다.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCsv(String(reader.result || '').replace(/^\uFEFF/, ''));
      if (rows.length < 2) {
        showToast('CSV에 헤더와 곡 데이터가 필요합니다.');
        return;
      }
      const headers = rows[0].map((header) => header.trim().toLowerCase());
      const valueAt = (row: string[], name: string) => row[headers.indexOf(name)] || '';
      const validGenres: Genre[] = ['HIP-HOP', 'K-POP', 'J-POP', 'POP-SONG', 'R&B', 'ORIGINAL'];
      let imported = 0;
      rows.slice(1, 501).forEach((row, index) => {
        const title = valueAt(row, 'title') || valueAt(row, '곡제목');
        if (!title.trim()) return;
        const rawGenre = (valueAt(row, 'genre') || valueAt(row, '장르') || 'K-POP').toUpperCase() as Genre;
        const genre = validGenres.includes(rawGenre) ? rawGenre : 'K-POP';
        const duration = valueAt(row, 'duration') || valueAt(row, '재생시간') || '03:30';
        onAddSong({
          id: `navi-csv-${Date.now()}-${index}`,
          title: title.trim(),
          artist: (valueAt(row, 'artist') || valueAt(row, '가수') || 'NAVI').trim(),
          originalArtist: (valueAt(row, 'originalartist') || valueAt(row, '원곡자')).trim() || undefined,
          genre,
          coverImage: (valueAt(row, 'coverimage') || valueAt(row, '앨범아트')).trim() || COVER_PRESETS[0].url,
          duration,
          durationSeconds: parseDurationSeconds(duration),
          releaseDate: valueAt(row, 'releasedate') || valueAt(row, '발매일') || new Date().toISOString().split('T')[0],
          views: 0,
          likes: 0,
          isOriginal: (valueAt(row, 'isoriginal') || valueAt(row, '오리지널')).toLowerCase() === 'true',
          lyrics: valueAt(row, 'lyrics') || valueAt(row, '가사'),
          description: valueAt(row, 'description') || valueAt(row, '설명'),
          audioFreqs: [],
          bpm: Number(valueAt(row, 'bpm')) || 100,
          key: valueAt(row, 'key') || valueAt(row, '키') || 'C Major',
        });
        imported += 1;
      });
      showToast(`${imported}곡을 CSV에서 등록했습니다.`);
    };
    reader.onerror = () => showToast('CSV 파일을 읽지 못했습니다.');
    reader.readAsText(file, 'utf-8');
  };

  // Login handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const credentials = { adminId: adminId.trim(), password };
    setIsAuthenticating(true);
    setAuthError('');

    try {
      const session = await verifyAdminCredentials(credentials);
      storeAdminSession(session);
      setIsLoggedIn(true);
      onAuthenticated(session);
      showToast('어드민으로 로그인되었습니다.');
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : '관리자 로그인에 실패했습니다.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Logout handler
  const handleLogout = () => {
    setIsLoggedIn(false);
    clearStoredAdminSession();
    onLoggedOut();
    setAdminId('');
    setPassword('');
    showToast('로그아웃 되었습니다.');
  };

  // Open Form for Add
  const handleOpenAddForm = () => {
    setEditingSong(null);
    setKeyModalSearch('');
    setIsKeyDropdownOpen(false);
    setFormData({
      title: '',
      artist: 'NAVI',
      genre: 'ORIGINAL',
      coverImage: COVER_PRESETS[0].url,
      duration: '03:30',
      releaseDate: new Date().toISOString().split('T')[0],
      description: '',
      lyrics: '',
      bpm: 100,
      key: '',
      isOriginal: false,
    });
    setIsFormOpen(true);
  };

  // Open Form for Edit
  const handleOpenEditForm = async (song: Song) => {
    let editableSong = song;
    try {
      editableSong = await loadSongDetail(song.id);
    } catch (error) {
      showToast(error instanceof Error ? error.message : '곡 상세정보를 불러오지 못했습니다.');
      return;
    }
    setEditingSong(editableSong);
    setKeyModalSearch('');
    setIsKeyDropdownOpen(false);
    setFormData({
      title: editableSong.title,
      artist: editableSong.artist || 'NAVI',
      genre: editableSong.genre,
      coverImage: editableSong.coverImage,
      duration: editableSong.duration,
      releaseDate: editableSong.releaseDate,
      description: editableSong.description || '',
      lyrics: editableSong.lyrics || '',
      bpm: editableSong.bpm || 100,
      key: editableSong.key || '',
      isOriginal: editableSong.isOriginal,
    });
    setIsFormOpen(true);
  };

  // Calculate duration in seconds helper
  const parseDurationSeconds = (durStr: string): number => {
    const parts = durStr.split(':');
    if (parts.length === 2) {
      const min = parseInt(parts[0], 10) || 0;
      const sec = parseInt(parts[1], 10) || 0;
      return min * 60 + sec;
    }
    return 200;
  };

  // Save (Create or Update) Song
  const handleSaveSong = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      showToast('곡 제목을 입력해주세요.');
      return;
    }

    const durationSeconds = parseDurationSeconds(formData.duration);

    if (editingSong) {
      // Update
      const updated: Song = {
        ...editingSong,
        title: formData.title.trim(),
        artist: formData.artist.trim() || 'NAVI',
        originalArtist: undefined,
        genre: formData.genre,
        coverImage: formData.coverImage.trim(),
        duration: formData.duration.trim(),
        durationSeconds,
        releaseDate: formData.releaseDate,
        description: formData.description,
        lyrics: formData.lyrics,
        bpm: Number(formData.bpm) || 100,
        key: formData.key,
        isOriginal: formData.isOriginal,
      };
      onUpdateSong(updated);
      showToast(`'${updated.title}' 곡 정보가 수정되었습니다.`);
    } else {
      // Create
      const newSong: Song = {
        id: `navi-custom-${Date.now()}`,
        title: formData.title.trim(),
        artist: formData.artist.trim() || 'NAVI',
        originalArtist: undefined,
        genre: formData.genre,
        coverImage: formData.coverImage.trim() || COVER_PRESETS[0].url,
        duration: formData.duration.trim() || '03:30',
        durationSeconds,
        releaseDate: formData.releaseDate || new Date().toISOString().split('T')[0],
        views: 0,
        likes: 0,
        isOriginal: formData.isOriginal,
        lyrics: formData.lyrics,
        description: formData.description,
        audioFreqs: [261.63, 329.63, 392.00, 523.25],
        bpm: Number(formData.bpm) || 100,
        key: formData.key,
      };
      onAddSong(newSong);
      showToast(`'${newSong.title}' 새 곡이 등록되었습니다.`);
    }

    setIsFormOpen(false);
  };

  // Delete Song
  const handleDelete = (song: Song) => {
    setSongToDelete(song);
  };

  const refreshRecovery = async () => {
    setIsRecoveryLoading(true);
    try {
      setRecoveryState(await onLoadRecovery());
    } catch (error) {
      showToast(error instanceof Error ? error.message : '복구 목록을 불러오지 못했습니다.');
    } finally {
      setIsRecoveryLoading(false);
    }
  };

  const openRecoveryTab = () => {
    setAdminSubTab('recovery');
    void refreshRecovery();
  };

  const handleManualBackup = async () => {
    setRecoveryAction('manual');
    try {
      await onCreateBackup();
      showToast('현재 곡 목록을 안전하게 백업했습니다.');
      await refreshRecovery();
    } catch (error) {
      showToast(error instanceof Error ? error.message : '수동 백업에 실패했습니다.');
    } finally {
      setRecoveryAction(null);
    }
  };

  const handleRestoreBackup = async (backupId: string, createdAt: string) => {
    if (!window.confirm(`${new Date(createdAt).toLocaleString('ko-KR')} 백업으로 되돌리시겠습니까?\n현재 상태도 먼저 자동 백업됩니다.`)) return;
    setRecoveryAction(`backup:${backupId}`);
    try {
      await onRestoreBackup(backupId);
      showToast('선택한 백업으로 곡 목록을 복원했습니다.');
      await refreshRecovery();
    } catch (error) {
      showToast(error instanceof Error ? error.message : '백업 복원에 실패했습니다.');
    } finally {
      setRecoveryAction(null);
    }
  };

  const handleRestoreTrash = async (trashId: string, title: string) => {
    setRecoveryAction(`trash:${trashId}`);
    try {
      await onRestoreTrash([trashId]);
      showToast(`'${title}' 곡을 휴지통에서 복원했습니다.`);
      await refreshRecovery();
    } catch (error) {
      showToast(error instanceof Error ? error.message : '삭제된 곡 복원에 실패했습니다.');
    } finally {
      setRecoveryAction(null);
    }
  };

  const handleEmptyTrash = async () => {
    const count = recoveryState?.trash.length || 0;
    if (count === 0) return;
    const confirmed = window.confirm(
      `휴지통의 ${count}곡을 정말로 영구 삭제하시겠습니까?\n삭제한 항목은 다시 복구할 수 없습니다.`,
    );
    if (!confirmed) return;

    setRecoveryAction('empty-trash');
    try {
      await onEmptyTrash();
      showToast(`휴지통의 ${count}곡을 영구 삭제했습니다.`);
      await refreshRecovery();
    } catch (error) {
      showToast(error instanceof Error ? error.message : '휴지통을 비우지 못했습니다.');
    } finally {
      setRecoveryAction(null);
    }
  };

  // Transpose individual song key
  const handleTransposeSongKey = (song: Song, semitones: number) => {
    if (!song.key || !song.key.trim() || song.key === '(빈칸, key없음)' || song.key === '(빈칸 / Key 없음)') {
      showToast('Key가 설정되어 있지 않아 이조할 수 없습니다.');
      return;
    }
    const newKey = shiftMusicalKey(song.key, semitones);
    if (!newKey) return;
    const updated = { ...song, key: newKey };
    onUpdateSong(updated);
    showToast(`'${song.title}' Key가 ${song.key} → ${newKey}(으)로 변경되었습니다.`);
  };

  // Direct Key Change
  const handleDirectKeyChange = (song: Song, newKey: string) => {
    const updated = { ...song, key: newKey };
    onUpdateSong(updated);
    showToast(`'${song.title}' Key가 ${newKey ? `${newKey}(으)로` : '(빈칸, key없음)으로'} 변경되었습니다.`);
  };

  // Filter songs for Song List tab
  const filteredSongs = songs.filter((s) => {
    const matchesSearch =
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.artist.toLowerCase().includes(search.toLowerCase()) ||
      (s.originalArtist && s.originalArtist.toLowerCase().includes(search.toLowerCase()));
    const matchesGenre = genreFilter === 'ALL' || s.genre === genreFilter;
    return matchesSearch && matchesGenre;
  });

  // Filter keys for Add/Edit Song Modal Key selector
  const filteredModalKeyOptions = React.useMemo(() => {
    const options = [
      { value: '', label: '(빈칸, key없음)' },
      ...ALL_KEYS.map((k) => ({ value: k, label: k })),
    ];
    const rawQ = keyModalSearch.trim();
    if (!rawQ) return options;

    const qLower = rawQ.toLowerCase();

    return options.filter((opt) => {
      if (!opt.value) {
        // '(빈칸, key없음)'
        return (
          '빈칸'.includes(rawQ) ||
          '없음'.includes(rawQ) ||
          'key'.includes(qLower) ||
          'empty'.includes(qLower)
        );
      }

      const keyName = opt.value; // e.g. "A Major", "C♯ minor", "D♭ Major"
      const [rootNote] = keyName.split(' '); // e.g. "A", "C♯", "D♭"
      const rootLower = rootNote.toLowerCase(); // e.g. "a", "c♯", "d♭"
      const keyNameLower = keyName.toLowerCase();

      // Check root note start/inclusion first (so 'a' or 'b' matches root note rather than "Major" or "minor")
      if (rootLower.startsWith(qLower) || rootLower.includes(qLower)) {
        return true;
      }

      // Check full key name prefix match (e.g. "b major", "c minor")
      if (keyNameLower.startsWith(qLower)) {
        return true;
      }

      // Allow searching by scale word (e.g. "major", "minor", "maj", "min") for queries 3+ chars long
      if (qLower.length >= 3 && keyNameLower.includes(qLower)) {
        return true;
      }

      return false;
    });
  }, [keyModalSearch]);

  // ---------------------------------------------------------
  // UNAUTHENTICATED: LOGIN VIEW
  // ---------------------------------------------------------
  if (!isLoggedIn) {
    return (
      <div className="max-w-7xl mx-auto px-6 sm:px-10 py-12 flex flex-col items-center justify-center min-h-[70vh]">
        <div className="w-full max-w-md dark:bg-[#121212] bg-white border dark:border-neutral-800 border-slate-200 rounded-3xl p-8 shadow-2xl relative overflow-hidden transition-all">
          <div className="absolute -top-12 -right-12 w-40 h-40 bg-[#bef264]/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-[#bef264]/10 border border-[#bef264]/30 flex items-center justify-center mx-auto mb-4 text-[#65a30d] dark:text-[#bef264] shadow-inner">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-display dark:text-white text-slate-900 tracking-wider">
              NAVI ADMIN LOGIN
            </h1>
            <p className="text-xs dark:text-neutral-400 text-slate-500 mt-2">
              나비 노래책 어드민 전용 곡 & Key 관리 모드
            </p>
          </div>

          {authError && (
            <div className="mb-6 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-bold flex items-center gap-2 animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold dark:text-neutral-300 text-slate-700 mb-2">
                어드민 아이디
              </label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-neutral-400 absolute left-4" />
                <input
                  type="text"
                  required
                  value={adminId}
                  onChange={(e) => setAdminId(e.target.value)}
                  placeholder="어드민 ID 입력"
                  className="w-full dark:bg-neutral-900 bg-slate-50 border dark:border-neutral-800 border-slate-300 focus:border-[#bef264] dark:text-white text-slate-900 text-sm rounded-2xl py-3.5 pl-11 pr-4 outline-none transition-all font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold dark:text-neutral-300 text-slate-700 mb-2">
                비밀번호 / Key
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-4" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="비밀번호 입력"
                  className="w-full dark:bg-neutral-900 bg-slate-50 border dark:border-neutral-800 border-slate-300 focus:border-[#bef264] dark:text-white text-slate-900 text-sm rounded-2xl py-3.5 pl-11 pr-4 outline-none transition-all font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isAuthenticating}
              className="w-full py-4 rounded-2xl bg-[#bef264] hover:bg-[#a3e635] disabled:cursor-wait disabled:opacity-60 text-black font-black text-sm uppercase tracking-wider transition-all shadow-lg shadow-[#bef264]/20 active:scale-[0.98] mt-2 flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-5 h-5" />
              <span>{isAuthenticating ? '확인 중...' : '관리자 로그인'}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------
  // AUTHENTICATED: ADMIN MANAGEMENT DASHBOARD
  // ---------------------------------------------------------
  return (
    <div className="max-w-7xl mx-auto px-6 sm:px-10 py-10 space-y-8 animate-fade-in">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-50 bg-[#121212] text-white border border-[#bef264]/40 px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 animate-bounce-subtle">
          <CheckCircle2 className="w-5 h-5 text-[#bef264]" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {syncError && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-xs font-bold text-red-600 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>공용 데이터 저장 오류: {syncError}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 dark:bg-[#121212] bg-white border dark:border-neutral-800 border-slate-200 p-6 sm:p-8 rounded-3xl shadow-lg relative overflow-hidden">
        <div className="space-y-2 z-10">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-[#bef264]/20 text-[#65a30d] dark:text-[#bef264] border border-[#bef264]/40 text-xs font-extrabold uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              NAVI ADMIN CENTER
            </span>
            <span className="text-xs dark:text-neutral-400 text-slate-500 font-mono">
              Total Songs: <strong className="dark:text-white text-slate-900">{songs.length}</strong>개
            </span>
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
              syncState === 'error'
                ? 'border-red-500/30 bg-red-500/10 text-red-500'
                : syncState === 'saving'
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-500'
                  : 'border-[#bef264]/30 bg-[#bef264]/10 text-[#65a30d] dark:text-[#bef264]'
            }`}>
              {syncState === 'saving' ? '공용 데이터 저장 중' : syncState === 'error' ? '저장 실패' : '공용 데이터 연결됨'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-display dark:text-white text-slate-900 tracking-wide">
            노래 관리 센터
          </h1>
          <p className="text-xs sm:text-sm dark:text-neutral-400 text-slate-600">
            새 곡 등록, 가사/설명 수정, Key 변경사항이 모든 방문자에게 공유됩니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 z-10 w-full md:w-auto">
          <button
            onClick={handleOpenAddForm}
            className="flex-1 md:flex-none py-3.5 px-5 rounded-2xl bg-[#bef264] hover:bg-[#a3e635] text-black font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#bef264]/20 active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>새 곡 등록하기</span>
          </button>

          <label className="flex-1 md:flex-none cursor-pointer py-3.5 px-5 rounded-2xl dark:bg-neutral-800 dark:hover:bg-neutral-700 bg-slate-100 hover:bg-slate-200 border dark:border-neutral-700 border-slate-300 dark:text-neutral-200 text-slate-700 font-bold text-xs transition-all flex items-center justify-center gap-2">
            <Upload className="w-4 h-4" />
            <span>CSV 일괄 등록</span>
            <input type="file" accept=".csv,text/csv" onChange={handleCsvImport} className="hidden" />
          </label>

          <button
            onClick={() => {
              setResetConfirmText('');
              setIsResetConfirmOpen(true);
            }}
            title="초기 데이터로 리셋"
            className="py-3.5 px-4 rounded-2xl dark:bg-neutral-800 dark:hover:bg-neutral-700 bg-slate-100 hover:bg-slate-200 border dark:border-neutral-700 border-slate-300 dark:text-neutral-300 text-slate-700 font-bold text-xs transition-all flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">초기화</span>
          </button>

          <button
            onClick={handleLogout}
            className="py-3.5 px-4 rounded-2xl dark:bg-red-500/20 dark:hover:bg-red-500/30 bg-red-50 hover:bg-red-100 border border-red-500/30 text-red-600 dark:text-red-400 font-bold text-xs transition-all flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span>로그아웃</span>
          </button>
        </div>
      </div>

      {/* Admin Sub-Navigation Tabs Bar */}
      <div className="flex items-center gap-2 border-b dark:border-neutral-800 border-slate-200 pb-3 overflow-x-auto">
        <button
          onClick={() => setAdminSubTab('songs')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            adminSubTab === 'songs'
              ? 'bg-[#bef264] text-black font-extrabold shadow-md shadow-[#bef264]/20'
              : 'dark:bg-neutral-900 bg-slate-100 dark:text-neutral-400 text-slate-600 hover:dark:text-white hover:bg-slate-200'
          }`}
        >
          <Music className="w-4 h-4" />
          <span>노래 목록 관리</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/20">
            {songs.length}
          </span>
        </button>

        <button
          onClick={openRecoveryTab}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            adminSubTab === 'recovery'
              ? 'bg-[#bef264] text-black font-extrabold shadow-md shadow-[#bef264]/20'
              : 'dark:bg-neutral-900 bg-slate-100 dark:text-neutral-400 text-slate-600 hover:dark:text-white hover:bg-slate-200'
          }`}
        >
          <ArchiveRestore className="w-4 h-4" />
          <span>백업 & 휴지통</span>
          {recoveryState && recoveryState.trash.length > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-red-500/20 text-red-500">
              {recoveryState.trash.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setAdminSubTab('securityKey')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            adminSubTab === 'securityKey'
              ? 'bg-[#bef264] text-black font-extrabold shadow-md shadow-[#bef264]/20'
              : 'dark:bg-neutral-900 bg-slate-100 dark:text-neutral-400 text-slate-600 hover:dark:text-white hover:bg-slate-200'
          }`}
        >
          <Lock className="w-4 h-4" />
          <span>어드민 보안 Key 설정</span>
        </button>
      </div>

      {/* --------------------------------------------------------- */}
      {/* SUB TAB 1: SONG MANAGEMENT PAGE                           */}
      {/* --------------------------------------------------------- */}
      {adminSubTab === 'songs' && (
        <div className="space-y-6">
          {/* Filter and Search Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 dark:bg-[#121212] bg-white border dark:border-neutral-800 border-slate-200 p-4 rounded-2xl shadow-sm">
            {/* Search */}
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="곡 제목, 아티스트 검색..."
                className="w-full dark:bg-neutral-900 bg-slate-50 border dark:border-neutral-800 border-slate-200 focus:border-[#bef264] text-xs dark:text-white text-slate-900 rounded-xl py-2.5 pl-10 pr-4 outline-none"
              />
            </div>

            {/* Genre Pill Filter */}
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
              {(['ALL', 'ORIGINAL', 'K-POP', 'J-POP', 'POP-SONG', 'R&B', 'HIP-HOP'] as Genre[]).map((g) => (
                <button
                  key={g}
                  onClick={() => setGenreFilter(g)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                    genreFilter === g
                      ? 'bg-[#bef264] text-black font-extrabold shadow-sm'
                      : 'dark:bg-neutral-900 dark:text-neutral-400 dark:hover:text-white bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Song List Table / Grid */}
          <div className="dark:bg-[#121212] bg-white border dark:border-neutral-800 border-slate-200 rounded-3xl overflow-hidden shadow-lg">
            <div className="p-5 border-b dark:border-neutral-800 border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Music className="w-5 h-5 text-[#65a30d] dark:text-[#bef264]" />
                <h2 className="text-base font-bold dark:text-white text-slate-900">
                  등록된 곡 목록 ({filteredSongs.length})
                </h2>
              </div>
            </div>

            {filteredSongs.length === 0 ? (
              <div className="p-12 text-center text-slate-500 dark:text-neutral-500">
                검색 결과에 해당하는 곡이 없습니다.
              </div>
            ) : (
              <div className="divide-y dark:divide-neutral-800/80 divide-slate-100">
                {filteredSongs.map((song) => (
                  <div
                    key={song.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-neutral-900/40 transition-colors"
                  >
                    {/* Song Meta */}
                    <div className="flex items-center gap-4 min-w-0">
                      <SafeImage
                        src={song.coverImage}
                        alt={song.title}
                        loading="lazy"
                        decoding="async"
                        className="w-14 h-14 rounded-2xl object-cover shrink-0 border dark:border-neutral-800 border-slate-200 shadow-sm"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-medium dark:text-white text-slate-900 truncate">
                            {song.title}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#bef264]/20 text-[#65a30d] dark:text-[#bef264] border border-[#bef264]/30">
                            {song.genre}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-neutral-800 text-neutral-300 border border-neutral-700">
                            Key: {song.key && song.key.trim() ? song.key : '(빈칸, key없음)'}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm dark:text-neutral-300 text-slate-700">
                          가수: <strong className="dark:text-[#bef264] text-[#65a30d] font-bold">{song.artist}</strong>
                        </p>
                      </div>
                    </div>

                    {/* Edit & Delete Action Buttons */}
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        onClick={() => handleOpenEditForm(song)}
                        className="py-2 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-white font-bold text-xs transition-all flex items-center gap-1.5 border border-slate-300 dark:border-neutral-700"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#65a30d] dark:text-[#bef264]" />
                        <span>편집</span>
                      </button>

                      <button
                        onClick={() => handleDelete(song)}
                        className="py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-600 dark:text-red-400 font-bold text-xs transition-all flex items-center gap-1.5 border border-red-200 dark:border-red-500/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>삭제</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* --------------------------------------------------------- */}
      {/* SUB TAB 2: BACKUP & TRASH RECOVERY PAGE                   */}
      {/* --------------------------------------------------------- */}
      {adminSubTab === 'recovery' && (
        <div className="space-y-6 animate-fade-in">
          <div className="dark:bg-[#121212] bg-white border dark:border-neutral-800 border-slate-200 rounded-3xl p-6 shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-[#bef264]/20 text-[#65a30d] dark:text-[#bef264]">
                  <DatabaseBackup className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-black dark:text-white text-slate-900">데이터 안전 복구 센터</h2>
                  <p className="text-xs dark:text-neutral-400 text-slate-500 mt-1">
                    모든 수정 전에 자동 백업하며, 삭제곡은 {recoveryState?.trashRetentionDays || 90}일 동안 휴지통에 보관합니다.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleManualBackup()}
                  disabled={recoveryAction !== null || isRecoveryLoading}
                  className="px-4 py-2.5 rounded-xl bg-[#bef264] hover:bg-[#a3e635] disabled:opacity-50 text-black text-xs font-black flex items-center gap-2"
                >
                  <DatabaseBackup className="w-4 h-4" />
                  지금 백업
                </button>
                <button
                  type="button"
                  onClick={() => void refreshRecovery()}
                  disabled={recoveryAction !== null || isRecoveryLoading}
                  className="px-4 py-2.5 rounded-xl dark:bg-neutral-800 bg-slate-100 border dark:border-neutral-700 border-slate-300 text-xs font-bold flex items-center gap-2 disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${isRecoveryLoading ? 'animate-spin' : ''}`} />
                  새로고침
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="dark:bg-[#121212] bg-white border dark:border-neutral-800 border-slate-200 rounded-3xl overflow-hidden shadow-lg">
              <div className="p-5 border-b dark:border-neutral-800 border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-[#65a30d] dark:text-[#bef264]" />
                  <h3 className="font-bold dark:text-white text-slate-900">최근 자동 백업</h3>
                </div>
                <span className="text-[10px] font-bold text-neutral-400">
                  최대 {recoveryState?.backupLimit || 30}개
                </span>
              </div>
              <div className="max-h-[520px] overflow-y-auto divide-y dark:divide-neutral-800 divide-slate-100">
                {isRecoveryLoading && !recoveryState ? (
                  <div className="p-10 text-center text-xs text-neutral-400">복구 목록을 불러오는 중입니다.</div>
                ) : recoveryState?.backups.length ? (
                  recoveryState.backups.map((backup) => (
                    <div key={backup.id} className="p-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-bold dark:text-white text-slate-900">
                          {new Date(backup.createdAt).toLocaleString('ko-KR')}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                          {BACKUP_REASON_LABELS[backup.reason] || backup.reason} · {backup.songCount}곡
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleRestoreBackup(backup.id, backup.createdAt)}
                        disabled={recoveryAction !== null}
                        className="shrink-0 px-3 py-2 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-600 dark:text-blue-300 text-xs font-bold disabled:opacity-50"
                      >
                        {recoveryAction === `backup:${backup.id}` ? '복원 중' : '이 백업 복원'}
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="p-10 text-center text-xs text-neutral-400">아직 생성된 백업이 없습니다.</div>
                )}
              </div>
            </section>

            <section className="dark:bg-[#121212] bg-white border dark:border-neutral-800 border-slate-200 rounded-3xl overflow-hidden shadow-lg">
              <div className="p-5 border-b dark:border-neutral-800 border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trash2 className="w-5 h-5 text-red-500" />
                  <h3 className="font-bold dark:text-white text-slate-900">삭제곡 휴지통</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-neutral-400">
                    {recoveryState?.trash.length || 0}곡
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleEmptyTrash()}
                    disabled={!recoveryState?.trash.length || recoveryAction !== null || isRecoveryLoading}
                    className="px-3 py-1.5 rounded-lg border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-300 text-[10px] font-black disabled:opacity-40 flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {recoveryAction === 'empty-trash' ? '삭제 중' : '전체 삭제'}
                  </button>
                </div>
              </div>
              <div className="max-h-[520px] overflow-y-auto divide-y dark:divide-neutral-800 divide-slate-100">
                {isRecoveryLoading && !recoveryState ? (
                  <div className="p-10 text-center text-xs text-neutral-400">휴지통을 불러오는 중입니다.</div>
                ) : recoveryState?.trash.length ? (
                  recoveryState.trash.map((item) => (
                    <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <SafeImage
                          src={item.coverImage}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="w-11 h-11 rounded-xl object-cover border dark:border-neutral-800 border-slate-200"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold dark:text-white text-slate-900 truncate">{item.title}</p>
                          <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                            {item.artist} · {new Date(item.deletedAt).toLocaleString('ko-KR')}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleRestoreTrash(item.id, item.title)}
                        disabled={recoveryAction !== null}
                        className="shrink-0 px-3 py-2 rounded-xl bg-[#bef264]/10 border border-[#bef264]/30 text-[#65a30d] dark:text-[#bef264] text-xs font-bold disabled:opacity-50 flex items-center gap-1.5"
                      >
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        {recoveryAction === `trash:${item.id}` ? '복원 중' : '복원'}
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="p-10 text-center text-xs text-neutral-400">삭제된 곡이 없습니다.</div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------- */}
      {/* SUB TAB 4: ADMIN SECURITY KEY CONFIG PAGE                 */}
      {/* --------------------------------------------------------- */}
      {adminSubTab === 'securityKey' && (
        <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
          <div className="dark:bg-[#121212] bg-white border dark:border-neutral-800 border-slate-200 rounded-3xl p-6 sm:p-8 shadow-lg space-y-6">
            <div className="flex items-center gap-3 border-b dark:border-neutral-800 border-slate-200 pb-5">
              <div className="p-3 rounded-2xl bg-[#bef264]/20 text-[#65a30d] dark:text-[#bef264]">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-black font-display dark:text-white text-slate-900">
                  어드민 접속 Key(비밀번호)
                </h2>
                <p className="text-xs dark:text-neutral-400 text-slate-500">
                  기존과 동일하게 아이디와 비밀번호로 관리자 화면에 접속합니다.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl dark:bg-neutral-900 bg-slate-50 border dark:border-neutral-800 border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-400">현재 보안 Key 상태:</span>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#bef264]/20 text-[#65a30d] dark:text-[#bef264] border border-[#bef264]/30">
                  서버 보안 적용됨
                </span>
              </div>
              <p className="text-xs font-mono dark:text-neutral-300 text-slate-700">
                어드민 ID: <strong className="text-[#65a30d] dark:text-[#bef264]">{getStoredAdminSession()?.adminId || 'navi'}</strong>
              </p>
            </div>

            <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4 text-xs leading-relaxed text-slate-600 dark:text-blue-100">
              비밀번호가 사이트 코드에 공개되지 않도록 Netlify의 <strong>NAVI_ADMIN_PASSWORD</strong> 환경변수에서 관리합니다.
              비밀번호를 바꾸려면 해당 환경변수 값을 변경한 뒤 사이트를 다시 배포하면 됩니다.
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------- */}
      {/* ADD / EDIT SONG MODAL                                     */}
      {/* --------------------------------------------------------- */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-2xl my-8 dark:bg-[#121212] bg-white border dark:border-neutral-800 border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl dark:text-white text-slate-900">
            <button
              onClick={() => setIsFormOpen(false)}
              className="absolute top-6 right-6 p-2 rounded-full dark:bg-neutral-900 bg-slate-100 hover:bg-slate-200 dark:hover:bg-neutral-800 text-slate-500 dark:text-neutral-400 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 rounded-2xl bg-[#bef264]/20 text-[#65a30d] dark:text-[#bef264]">
                <Music className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-black font-display">
                  {editingSong ? '곡 정보 수정' : '새 곡 등록하기'}
                </h2>
                <p className="text-xs dark:text-neutral-400 text-slate-500">
                  {editingSong ? `'${editingSong.title}' 곡 세부사항 및 Key를 편집합니다.` : '새로운 곡의 세부사항, Key 및 가사를 작성하세요.'}
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveSong} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Title */}
                <div>
                  <label className="block text-xs font-bold dark:text-neutral-300 text-slate-700 mb-1">
                    곡 제목 *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="예: 그날의 온도"
                    className="w-full dark:bg-neutral-900 bg-slate-50 border dark:border-neutral-800 border-slate-300 focus:border-[#bef264] rounded-xl py-2.5 px-3.5 text-xs outline-none"
                  />
                </div>

                {/* Genre */}
                <div>
                  <label className="block text-xs font-bold dark:text-neutral-300 text-slate-700 mb-1">
                    장르
                  </label>
                  <select
                    value={formData.genre}
                    onChange={(e) => setFormData({ ...formData, genre: e.target.value as Genre })}
                    className="w-full dark:bg-neutral-900 bg-slate-50 border dark:border-neutral-800 border-slate-300 focus:border-[#bef264] rounded-xl py-2.5 px-3.5 text-xs outline-none"
                  >
                    <option value="ORIGINAL">ORIGINAL</option>
                    <option value="K-POP">K-POP</option>
                    <option value="J-POP">J-POP</option>
                    <option value="POP-SONG">POP-SONG</option>
                    <option value="R&B">R&B</option>
                    <option value="HIP-HOP">HIP-HOP</option>
                  </select>
                </div>

                {/* Artist */}
                <div>
                  <label className="block text-xs font-bold dark:text-neutral-300 text-slate-700 mb-1">
                    가수 *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.artist}
                    onChange={(e) => setFormData({ ...formData, artist: e.target.value })}
                    placeholder="가수 이름을 입력하세요 (예: NAVI)"
                    className="w-full dark:bg-neutral-900 bg-slate-50 border dark:border-neutral-800 border-slate-300 focus:border-[#bef264] rounded-xl py-2.5 px-3.5 text-xs outline-none"
                  />
                </div>

                {/* Musical Key */}
                <div className="relative">
                  <label className="block text-xs font-bold dark:text-neutral-300 text-slate-700 mb-1">
                    Key (검색하여 선택)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={isKeyDropdownOpen ? keyModalSearch : (formData.key && formData.key.trim() ? formData.key : '(빈칸, key없음)')}
                      onFocus={() => {
                        setIsKeyDropdownOpen(true);
                        setKeyModalSearch('');
                      }}
                      onChange={(e) => {
                        setKeyModalSearch(e.target.value);
                        setIsKeyDropdownOpen(true);
                      }}
                      placeholder="Key 검색 (예: C major, A minor...)"
                      className="w-full dark:bg-neutral-900 bg-slate-50 border dark:border-neutral-800 border-slate-300 focus:border-[#bef264] rounded-xl py-2.5 pl-3.5 pr-10 text-xs outline-none font-mono font-bold dark:text-white text-slate-900 cursor-pointer"
                    />
                    <Search className="w-4 h-4 text-neutral-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  {isKeyDropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setIsKeyDropdownOpen(false)}
                      />
                      <div className="absolute z-30 left-0 right-0 mt-1 max-h-56 overflow-y-auto dark:bg-neutral-900 bg-white border dark:border-neutral-700 border-slate-200 rounded-xl shadow-2xl divide-y dark:divide-neutral-800 divide-slate-100 scrollbar-thin">
                        {filteredModalKeyOptions.length === 0 ? (
                          <div className="p-3 text-xs text-neutral-500 text-center">
                            일치하는 Key가 없습니다.
                          </div>
                        ) : (
                          filteredModalKeyOptions.map((opt) => (
                            <button
                              key={opt.value || 'empty-key'}
                              type="button"
                              onClick={() => {
                                setFormData({ ...formData, key: opt.value });
                                setIsKeyDropdownOpen(false);
                                setKeyModalSearch('');
                              }}
                              className={`w-full text-left px-3.5 py-2.5 text-xs font-medium font-mono hover:bg-[#bef264]/20 hover:text-[#65a30d] dark:hover:text-[#bef264] transition-colors flex items-center justify-between ${
                                formData.key === opt.value
                                  ? 'bg-[#bef264]/10 text-[#65a30d] dark:text-[#bef264] font-bold'
                                  : 'dark:text-neutral-200 text-slate-800'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {formData.key === opt.value && <Check className="w-3.5 h-3.5 text-[#65a30d] dark:text-[#bef264]" />}
                            </button>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Cover Image Selection / Custom Input & File Upload */}
              <div>
                <label className="block text-xs font-bold dark:text-neutral-300 text-slate-700 mb-1">
                  앨범아트 (커버 이미지 URL 또는 이미지 파일)
                </label>
                <div className="flex flex-col sm:flex-row gap-2 mb-2">
                  <input
                    type="text"
                    value={formData.coverImage}
                    onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })}
                    placeholder="https://... 또는 오른쪽 버튼으로 JPG/PNG 업로드"
                    className="flex-1 dark:bg-neutral-900 bg-slate-50 border dark:border-neutral-800 border-slate-300 focus:border-[#bef264] rounded-xl py-2.5 px-3.5 text-xs outline-none"
                  />
                  <label className="cursor-pointer py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 border dark:border-neutral-700 border-slate-300 text-xs font-bold dark:text-white text-slate-800 flex items-center justify-center gap-2 shrink-0 transition-all">
                    <Upload className="w-4 h-4 text-[#65a30d] dark:text-[#bef264]" />
                    <span>JPG/JPEG/PNG 업로드</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      onChange={handleImageFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Preview Thumbnail */}
                {formData.coverImage && (
                  <div className="flex items-center gap-3 p-2.5 my-2 rounded-xl bg-slate-50 dark:bg-neutral-900/60 border border-slate-200 dark:border-neutral-800">
                    <SafeImage
                      src={formData.coverImage}
                      alt="Album Art Preview"
                      loading="lazy"
                      decoding="async"
                      className="w-12 h-12 rounded-lg object-cover border dark:border-neutral-700 border-slate-300 shrink-0"
                    />
                    <div className="text-[11px] text-slate-600 dark:text-neutral-400 min-w-0">
                      <p className="font-bold text-slate-800 dark:text-neutral-200">앨범아트 미리보기</p>
                      <p className="truncate max-w-xs">{formData.coverImage.startsWith('data:') ? '업로드된 파일 이미지 (base64)' : formData.coverImage}</p>
                    </div>
                  </div>
                )}

                {/* Cover presets */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="text-[10px] text-neutral-400 shrink-0 font-bold">프리셋:</span>
                  {COVER_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setFormData({ ...formData, coverImage: preset.url })}
                      className={`relative w-11 h-11 rounded-xl border flex items-center justify-center transition-all shrink-0 overflow-hidden group ${
                        formData.coverImage === preset.url
                          ? 'ring-2 ring-[#bef264] border-[#bef264]'
                          : 'dark:border-neutral-800 border-slate-200 hover:border-slate-400 dark:hover:border-neutral-600'
                      }`}
                    >
                      <SafeImage
                        src={preset.url}
                        alt={`Preset ${preset.label}`}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors flex items-center justify-center" />
                      <span className="relative z-10 text-white font-black text-xs drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                        {preset.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold dark:text-neutral-300 text-slate-700 mb-1">
                  곡 설명
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="곡에 대한 감성적인 설명 한 줄"
                  className="w-full dark:bg-neutral-900 bg-slate-50 border dark:border-neutral-800 border-slate-300 focus:border-[#bef264] rounded-xl py-2.5 px-3.5 text-xs outline-none"
                />
              </div>

              {/* Lyrics */}
              <div>
                <label className="block text-xs font-bold dark:text-neutral-300 text-slate-700 mb-1">
                  가사
                </label>
                <textarea
                  rows={6}
                  value={formData.lyrics}
                  onChange={(e) => setFormData({ ...formData, lyrics: e.target.value })}
                  placeholder="가사를 줄바꿈하여 입력하세요..."
                  className="w-full dark:bg-neutral-900 bg-slate-50 border dark:border-neutral-800 border-slate-300 focus:border-[#bef264] rounded-xl p-3.5 text-xs outline-none leading-relaxed font-sans"
                />
              </div>

              {/* Save / Cancel buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t dark:border-neutral-800 border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="py-3 px-5 rounded-xl border dark:border-neutral-700 border-slate-300 dark:text-neutral-300 text-slate-700 font-bold text-xs hover:bg-slate-100 dark:hover:bg-neutral-800 transition-all"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="py-3 px-6 rounded-xl bg-[#bef264] hover:bg-[#a3e635] text-black font-black text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-lg shadow-[#bef264]/20"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingSong ? '수정사항 저장' : '등록 완료'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Destructive reset requires typed confirmation plus a final browser confirmation. */}
      {isResetConfirmOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="dark:bg-[#121212] bg-white border border-red-500/30 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-red-500/20 text-red-500">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold dark:text-white text-slate-900">전체 초기화 이중 확인</h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400">실수로 누르는 것을 막기 위한 보호 절차입니다.</p>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-800 dark:text-amber-100">
              현재 곡 목록은 초기화 직전에 서버에 자동 백업됩니다. 그래도 모든 커스텀 곡이 화면에서 사라지므로,
              계속하려면 아래에 <strong>초기화</strong>를 정확히 입력하세요.
            </div>

            <input
              type="text"
              value={resetConfirmText}
              onChange={(event) => setResetConfirmText(event.target.value)}
              placeholder="초기화"
              autoComplete="off"
              className="w-full rounded-2xl border dark:border-neutral-700 border-slate-300 dark:bg-neutral-900 bg-slate-50 px-4 py-3 text-sm font-bold outline-none focus:border-red-500"
            />

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-5 py-2.5 rounded-xl border dark:border-neutral-700 border-slate-300 text-xs font-bold"
              >
                취소
              </button>
              <button
                type="button"
                disabled={resetConfirmText !== '초기화'}
                onClick={() => {
                  if (!window.confirm('마지막 확인입니다. 정말 기본 곡 목록으로 초기화하시겠습니까?')) return;
                  onResetSongs();
                  setIsResetConfirmOpen(false);
                  setResetConfirmText('');
                  showToast('초기화 전 자동 백업 후 기본 목록으로 변경합니다.');
                }}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40 text-white text-xs font-black"
              >
                최종 초기화
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {songToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="dark:bg-[#121212] bg-white border dark:border-neutral-800 border-slate-200 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-red-500/20 text-red-500">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold dark:text-white text-slate-900">곡 삭제 확인</h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400">삭제 후 90일 동안 휴지통에서 복구할 수 있습니다.</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800">
              <p className="text-sm dark:text-neutral-200 text-slate-800 font-medium">
                정말로 <strong className="text-red-500 font-bold">'{songToDelete.title}'</strong> 곡을 삭제하시겠습니까?
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setSongToDelete(null)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-neutral-700 font-bold text-xs hover:bg-slate-100 dark:hover:bg-neutral-800 transition-all text-slate-700 dark:text-neutral-300"
              >
                취소
              </button>
              <button
                onClick={() => {
                  onDeleteSong(songToDelete.id);
                  showToast(`'${songToDelete.title}' 곡을 휴지통으로 이동했습니다.`);
                  setSongToDelete(null);
                }}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition-all shadow-md shadow-red-600/30 flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>삭제하기</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
