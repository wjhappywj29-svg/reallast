import React, { useState, useMemo, useEffect } from 'react';
import { Song, Genre } from '../types';
import { Search, ChevronRight, ChevronDown, Sparkles } from 'lucide-react';
import { YellowButterflySilhouette } from './YellowButterflySilhouette';
import { SafeImage } from './SafeImage';

interface SongbookViewProps {
  songs: Song[];
  onOpenDetail: (song: Song) => void;
  onPlaySong: (song: Song) => void;
}

const PAGE_SIZE = 40;

export const SongbookView: React.FC<SongbookViewProps> = ({
  songs,
  onOpenDetail,
  onPlaySong,
}) => {
  const [selectedGenre, setSelectedGenre] = useState<Genre>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Calculate genre counts
  const genreCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: songs.length,
      'HIP-HOP': 0,
      'K-POP': 0,
      'J-POP': 0,
      'POP-SONG': 0,
      'R&B': 0,
      ORIGINAL: 0,
    };

    songs.forEach((song) => {
      if (counts[song.genre] !== undefined) {
        counts[song.genre] += 1;
      }
    });

    return counts;
  }, [songs]);

  // Filter songs
  const filteredSongs = useMemo(() => {
    return songs.filter((song) => {
      const matchesGenre = selectedGenre === 'ALL' || song.genre === selectedGenre;
      const matchesQuery =
        searchQuery.trim() === '' ||
        song.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        song.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (song.originalArtist &&
          song.originalArtist.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesGenre && matchesQuery;
    });
  }, [songs, selectedGenre, searchQuery]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedGenre, searchQuery]);

  const visibleSongs = filteredSongs.slice(0, visibleCount);

  // Selected song for right side details
  const currentSelectedSong = useMemo(() => {
    if (!selectedSongId) return null;
    return songs.find((s) => s.id === selectedSongId) || null;
  }, [songs, selectedSongId]);

  const categories: { label: string; value: Genre; count: number }[] = [
    { label: '전체', value: 'ALL', count: genreCounts['ALL'] || 0 },
    { label: 'HIP-HOP', value: 'HIP-HOP', count: genreCounts['HIP-HOP'] || 0 },
    { label: 'K-POP', value: 'K-POP', count: genreCounts['K-POP'] || 0 },
    { label: 'J-POP', value: 'J-POP', count: genreCounts['J-POP'] || 0 },
    { label: 'POP-SONG', value: 'POP-SONG', count: genreCounts['POP-SONG'] || 0 },
    { label: 'R&B', value: 'R&B', count: genreCounts['R&B'] || 0 },
    { label: 'ORIGINAL', value: 'ORIGINAL', count: genreCounts['ORIGINAL'] || 0 },
  ];

  const formatGenreName = (genre: Genre) => {
    switch (genre) {
      case 'ORIGINAL':
        return 'ORIGINAL';
      case 'HIP-HOP':
        return 'HIP-HOP';
      case 'K-POP':
        return 'K-POP';
      case 'J-POP':
        return 'J-POP';
      case 'POP-SONG':
        return 'POP-SONG';
      case 'R&B':
        return 'R&B';
      default:
        return genre;
    }
  };

  return (
    <div className="w-full dark:bg-black bg-slate-50 min-h-screen dark:text-white text-slate-900 font-sans selection:bg-[#bef264] selection:text-black transition-colors duration-300">
      {/* Top Banner Section */}
      <div className="relative border-b dark:border-neutral-900 border-slate-200 overflow-hidden dark:bg-gradient-to-r dark:from-black dark:via-[#0a0a0a] dark:to-[#121212] bg-gradient-to-r from-slate-100 via-slate-50 to-slate-200">
        <div className="max-w-[1400px] mx-auto px-6 sm:px-10 py-10 lg:py-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          {/* Left Text & Search */}
          <div className="z-10 space-y-4 max-w-2xl">
            <h1 className="text-4xl sm:text-6xl font-bold font-display tracking-wider dark:text-white text-slate-900 uppercase">
              SONGBOOK
            </h1>

            <div className="space-y-1 dark:text-neutral-400 text-slate-600 text-sm sm:text-base">
              <p className="font-medium">나비의 모든 노래를 한곳에서 찾아보세요.</p>
              <p className="text-xs dark:text-neutral-500 text-slate-500 font-mono">총 {songs.length}곡</p>
            </div>

            {/* Search Input Bar */}
            <div className="relative pt-2 max-w-lg">
              <div className="relative flex items-center">
                <Search className="absolute left-4 w-4 h-4 dark:text-neutral-400 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="노래 제목 또는 아티스트 검색"
                  className="w-full pl-11 pr-4 py-3 rounded-full dark:bg-[#121212] bg-white border dark:border-neutral-800 border-slate-300 text-sm dark:text-white text-slate-900 dark:placeholder-neutral-500 placeholder-slate-400 focus:outline-none focus:border-[#bef264] transition-all shadow-sm"
                />
              </div>
            </div>
          </div>

          {/* Right Top Visual Graphic (Pure Yellow Butterfly Silhouette) */}
          <div className="relative w-full lg:w-[480px] h-[180px] lg:h-[210px] shrink-0 rounded-2xl overflow-hidden shadow-2xl">
            <YellowButterflySilhouette size="large" />
          </div>
        </div>
      </div>

      {/* Main 3-Column Content Layout */}
      <div className="max-w-[1400px] mx-auto px-6 sm:px-10 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Column 1: Genre Sidebar (lg:col-span-2) */}
          <div className="lg:col-span-2 space-y-2">
            <div className="flex flex-col space-y-1">
              {categories.map((cat) => {
                const isSelected = selectedGenre === cat.value;
                return (
                  <button
                    key={cat.value}
                    onClick={() => setSelectedGenre(cat.value)}
                    className={`w-full px-4 py-3 rounded-xl flex items-center justify-between text-xs font-bold transition-all ${
                      isSelected
                        ? 'dark:bg-white dark:text-black bg-slate-900 text-white shadow-md'
                        : 'dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900/60 text-slate-600 hover:text-slate-900 hover:bg-slate-200/80'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`text-[11px] font-mono px-2 py-0.5 rounded-full ${
                        isSelected ? 'dark:bg-black/10 bg-white/20' : 'dark:text-neutral-500 text-slate-400'
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Column 2: Song Table (lg:col-span-7 when detail open, lg:col-span-10 when closed) */}
          <div className={`space-y-4 transition-all duration-300 ${currentSelectedSong ? 'lg:col-span-7' : 'lg:col-span-10'}`}>
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-4 px-4 py-2 text-xs font-bold dark:text-neutral-500 text-slate-500 border-b dark:border-neutral-800 border-slate-200">
              <div className="col-span-5">곡 제목</div>
              <div className="col-span-3">가수</div>
              <div className="col-span-2">장르</div>
              <div className="col-span-2">KEY</div>
            </div>

            {/* Song Rows */}
            <div className="space-y-2">
              {filteredSongs.length === 0 ? (
                <div className="py-20 text-center dark:text-neutral-500 text-slate-500 text-sm">
                  검색 결과가 없습니다.
                </div>
              ) : (
                visibleSongs.map((song) => {
                  const isSelected = currentSelectedSong?.id === song.id;
                  return (
                    <div
                      key={song.id}
                      onClick={() => {
                        setSelectedSongId((prev) => (prev === song.id ? null : song.id));
                      }}
                      className={`grid grid-cols-12 gap-4 items-center px-4 py-3 rounded-2xl transition-all cursor-pointer border ${
                        isSelected
                          ? 'dark:bg-[#181818] dark:border-neutral-700 bg-slate-200/90 border-slate-300 shadow-md'
                          : 'dark:bg-[#101010]/80 dark:border-neutral-900 dark:hover:bg-[#151515] dark:hover:border-neutral-800 bg-white border-slate-200 hover:bg-slate-100/80 hover:border-slate-300 shadow-sm'
                      }`}
                    >
                      {/* Title & Cover */}
                      <div className="col-span-5 flex items-center gap-3 overflow-hidden">
                        <SafeImage
                          src={song.coverImage}
                          alt={song.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-lg object-cover border dark:border-white/5 border-slate-200 shrink-0"
                        />
                        <span className="font-medium text-base dark:text-white text-slate-900 truncate">
                          {song.title}
                        </span>
                      </div>

                      {/* Artist */}
                      <div className="col-span-3 text-xs sm:text-sm dark:text-neutral-100 text-slate-800 font-semibold truncate">
                        {song.artist}
                      </div>

                      {/* Genre */}
                      <div className="col-span-2 text-xs dark:text-neutral-400 text-slate-600 font-medium">
                        {formatGenreName(song.genre)}
                      </div>

                      {/* Key & Action Arrow */}
                      <div className="col-span-2 flex items-center justify-between text-xs dark:text-neutral-300 text-slate-700 font-mono">
                        <span>{song.key && song.key.trim() && song.key !== '(빈칸, key없음)' ? song.key : '-'}</span>
                        <ChevronRight
                          className={`w-4 h-4 transition-transform ${
                            isSelected ? 'text-[#84cc16] dark:text-[#bef264] translate-x-1' : 'dark:text-neutral-600 text-slate-400'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            {visibleCount < filteredSongs.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                className="mx-auto block rounded-full border border-slate-300 bg-white px-6 py-3 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                다음 {Math.min(PAGE_SIZE, filteredSongs.length - visibleCount)}곡 더 보기
              </button>
            )}
          </div>

          {/* Column 3: Song Info Side Panel ("곡 정보") (lg:col-span-3) */}
          {currentSelectedSong && (
            <div className="lg:col-span-3">
              <div className="sticky top-24 dark:bg-[#111111] bg-white border dark:border-neutral-800 border-slate-200 rounded-3xl p-6 space-y-6 shadow-xl">
                <h3 className="text-sm font-medium dark:text-white text-slate-900 tracking-wide uppercase font-display border-b dark:border-neutral-800 border-slate-200 pb-3">
                  곡 정보
                </h3>

                {/* Big Cover Image */}
                <div className="relative aspect-square w-full rounded-2xl overflow-hidden border dark:border-neutral-800 border-slate-200 shadow-2xl">
                  <SafeImage
                    src={currentSelectedSong.coverImage}
                    alt={currentSelectedSong.title}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Title & Artist */}
                <div className="space-y-2">
                  <h4 className="text-xl font-medium dark:text-white text-slate-900 leading-snug tracking-tight">
                    {currentSelectedSong.title}
                  </h4>
                  <div className="flex items-center gap-2 text-sm font-normal dark:text-neutral-300 text-slate-700">
                    <span className="text-xs dark:text-neutral-400 text-slate-500 font-normal">가수:</span>
                    <span className="dark:text-[#bef264] text-[#65a30d] font-medium text-sm">{currentSelectedSong.artist}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="px-3 py-1 rounded-full dark:bg-neutral-900 dark:border-neutral-800 dark:text-neutral-300 bg-slate-100 border-slate-300 text-slate-700 text-[11px] font-medium">
                      {formatGenreName(currentSelectedSong.genre)}
                    </span>
                  </div>
                </div>

                {/* Metadata Table */}
                <div className="space-y-2.5 pt-2 text-xs border-t dark:border-neutral-800/80 border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="dark:text-neutral-400 text-slate-500 font-medium">Key</span>
                    <span className="dark:text-white text-slate-900 font-semibold">
                      {currentSelectedSong.key && currentSelectedSong.key.trim() && currentSelectedSong.key !== '(빈칸, key없음)' ? currentSelectedSong.key : '-'}
                    </span>
                  </div>
                </div>

                {/* Detailed View Button */}
                <button
                  onClick={() => onOpenDetail(currentSelectedSong)}
                  className="w-full py-3.5 px-4 rounded-2xl dark:bg-neutral-900 dark:hover:bg-neutral-800 dark:border-neutral-700 dark:text-white bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-900 text-xs font-semibold transition-all text-center tracking-normal active:scale-98 shadow-md"
                >
                  상세정보 보기
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
