import React, { useState } from 'react';
import { Song } from '../types';
import { SongCard } from './SongCard';
import { LayoutGrid, List, SlidersHorizontal, Sparkles } from 'lucide-react';
import { SafeImage } from './SafeImage';

interface SongListProps {
  songs: Song[];
  onOpenDetails: (song: Song) => void;
  onResetFilters: () => void;
}

export const SongList: React.FC<SongListProps> = ({
  songs,
  onOpenDetails,
  onResetFilters,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'latest' | 'popular' | 'title'>('latest');

  // Sort songs
  const sortedSongs = [...songs].sort((a, b) => {
    if (sortBy === 'popular') return b.views - a.views;
    if (sortBy === 'title') return a.title.localeCompare(b.title);
    return new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime();
  });

  return (
    <section className="w-full px-6 sm:px-10 py-8 dark:bg-black bg-slate-50 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        {/* Section Header Matching Reference Image */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-3 border-b dark:border-neutral-800 border-slate-200">
          <div className="flex items-center gap-3">
            <h2 className="text-lg sm:text-xl font-medium dark:text-white text-slate-900 uppercase tracking-wide">
              Song List
            </h2>
            <span className="text-xs font-normal dark:text-neutral-400 dark:bg-neutral-900 dark:border-neutral-800 text-slate-600 bg-slate-200 border border-slate-300 px-2.5 py-0.5 rounded-full">
              {songs.length}곡
            </span>
          </div>

          {/* Right Header Controls / Column Labels */}
          <div className="flex items-center gap-6 text-xs dark:text-neutral-400 text-slate-600">
            <div className="hidden sm:flex items-center gap-6">
              <span 
                onClick={() => setSortBy('title')}
                className={`cursor-pointer dark:hover:text-white hover:text-slate-900 transition-colors ${sortBy === 'title' ? 'text-[#84cc16] dark:text-[#bef264] font-bold' : ''}`}
              >
                곡 제목
              </span>
              <span 
                onClick={() => setSortBy('popular')}
                className={`cursor-pointer dark:hover:text-white hover:text-slate-900 transition-colors ${sortBy === 'popular' ? 'text-[#84cc16] dark:text-[#bef264] font-bold' : ''}`}
              >
                아티스트
              </span>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 dark:bg-[#121212] bg-white px-3 py-1.5 rounded-lg border dark:border-neutral-800 border-slate-300 shadow-sm">
              <SlidersHorizontal className="w-3.5 h-3.5 dark:text-neutral-400 text-slate-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'latest' | 'popular' | 'title')}
                className="bg-transparent dark:text-white text-slate-900 text-xs outline-none cursor-pointer"
              >
                <option value="latest" className="dark:bg-neutral-900 bg-white">최신순</option>
                <option value="popular" className="dark:bg-neutral-900 bg-white">인기순</option>
                <option value="title" className="dark:bg-neutral-900 bg-white">가나다순</option>
              </select>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center dark:bg-[#121212] bg-white p-1 rounded-lg border dark:border-neutral-800 border-slate-300 shadow-sm">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1 rounded ${viewMode === 'grid' ? 'dark:bg-neutral-800 bg-slate-200 text-[#65a30d] dark:text-[#bef264]' : 'dark:text-neutral-500 text-slate-400 hover:text-slate-800 dark:hover:text-white'}`}
                aria-label="그리드 뷰"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1 rounded ${viewMode === 'list' ? 'dark:bg-neutral-800 bg-slate-200 text-[#65a30d] dark:text-[#bef264]' : 'dark:text-neutral-500 text-slate-400 hover:text-slate-800 dark:hover:text-white'}`}
                aria-label="리스트 뷰"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Songs Empty State */}
        {sortedSongs.length === 0 ? (
          <div className="text-center py-16 dark:bg-[#0f0f0f] bg-white rounded-2xl border dark:border-neutral-800/60 border-slate-200 shadow-sm my-6">
            <Sparkles className="w-10 h-10 dark:text-neutral-600 text-slate-400 mx-auto mb-3 animate-bounce" />
            <p className="dark:text-neutral-300 text-slate-700 font-medium text-base">검색된 노래가 없습니다.</p>
            <p className="dark:text-neutral-500 text-slate-500 text-xs mt-1">다른 검색어나 카테고리를 선택해보세요.</p>
            <button
              onClick={onResetFilters}
              className="mt-4 px-4 py-2 dark:bg-neutral-800 bg-slate-900 dark:hover:bg-neutral-700 hover:bg-slate-800 text-xs font-bold text-white rounded-full transition-colors"
            >
              전체 보기
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          /* Grid View - Matching Reference Image Card Layout */
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {sortedSongs.map((song) => (
              <SongCard
                key={song.id}
                song={song}
                onOpenDetails={onOpenDetails}
              />
            ))}
          </div>
        ) : (
          /* List View */
          <div className="flex flex-col gap-2">
            {sortedSongs.map((song, index) => {
              return (
                <div
                  key={song.id}
                  onClick={() => onOpenDetails(song)}
                  className="flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer dark:bg-[#121212] dark:border-neutral-800/60 dark:hover:border-neutral-700 dark:hover:bg-[#181818] bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 shadow-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-bold dark:text-neutral-500 text-slate-400 w-6 text-center">
                      {index + 1}
                    </span>
                    <SafeImage
                      src={song.coverImage}
                      alt={song.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-lg object-cover grayscale hover:grayscale-0 transition-all"
                    />
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-medium truncate dark:text-white text-slate-900 tracking-tight">
                        {song.title}
                      </p>
                      <p className="text-xs sm:text-sm dark:text-[#bef264] text-[#65a30d] font-normal truncate">
                        {song.artist} <span className="dark:text-neutral-400 text-slate-500 font-normal ml-1">• {song.genre}</span>
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
