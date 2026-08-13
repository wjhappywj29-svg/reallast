import React from 'react';
import { Song } from '../types';
import { X, Sparkles, Disc } from 'lucide-react';
import { SafeImage } from './SafeImage';

interface SongDetailModalProps {
  song: Song | null;
  onClose: () => void;
  onPlay?: (song: Song) => void;
  isCurrentPlaying?: boolean;
  isLiked?: boolean;
  onToggleLike?: (songId: string) => void;
}

export const SongDetailModal: React.FC<SongDetailModalProps> = ({
  song,
  onClose,
}) => {
  if (!song) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-2xl dark:bg-[#111] bg-white border dark:border-neutral-800 border-slate-200 rounded-3xl overflow-hidden shadow-2xl dark:text-white text-slate-900 max-h-[90vh] flex flex-col">
        {/* Top Header */}
        <div className="flex items-center justify-between p-6 border-b dark:border-neutral-800 border-slate-200 dark:bg-neutral-900/50 bg-slate-50">
          <div className="flex items-center gap-2">
            <Disc className="w-5 h-5 text-[#84cc16] dark:text-[#bef264] animate-spin-slow" />
            <span className="text-xs font-normal tracking-wide dark:text-neutral-400 text-slate-500 uppercase">
              Song Details & Lyrics
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:text-neutral-400 dark:hover:text-white bg-slate-200 hover:bg-slate-300 text-slate-600 hover:text-slate-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Header Info Banner */}
          <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
            <SafeImage
              src={song.coverImage}
              alt={song.title}
              referrerPolicy="no-referrer"
              className="w-36 h-36 rounded-2xl object-cover border dark:border-neutral-800 border-slate-200 shadow-xl shrink-0"
            />
            <div className="flex-1 text-center sm:text-left min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
                <span className="px-3 py-1 rounded-full bg-[#bef264]/20 border border-[#bef264]/40 text-[#65a30d] dark:text-[#bef264] text-xs font-normal uppercase tracking-wider">
                  {song.genre}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-medium dark:text-white text-slate-900 tracking-tight leading-snug my-2 break-words [word-break:break-word]">
                {song.title}
              </h2>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-base font-normal dark:text-neutral-200 text-slate-700 mt-2 break-words [word-break:break-word]">
                <span className="text-xs dark:text-neutral-400 text-slate-500 font-normal">가수:</span>
                <span className="dark:text-[#bef264] text-[#65a30d] font-medium text-base">{song.artist}</span>
                {song.originalArtist && (
                  <span className="text-xs dark:text-neutral-400 text-slate-500 font-normal ml-1">
                    (원곡: {song.originalArtist})
                  </span>
                )}
              </div>

              <div className="flex items-center justify-center sm:justify-start gap-4 mt-3 text-xs dark:text-neutral-400 text-slate-500 font-normal">
                <span>Key: <strong className="font-normal dark:text-neutral-200 text-slate-800">{song.key && song.key.trim() && song.key !== '(빈칸, key없음)' ? song.key : '-'}</strong></span>
              </div>
            </div>
          </div>

          {/* Song Description */}
          <div className="p-4 rounded-xl dark:bg-neutral-900/60 dark:border-neutral-800 bg-slate-100 border-slate-200 border text-xs sm:text-sm dark:text-neutral-300 text-slate-700 leading-relaxed break-words [word-break:break-word] min-w-0">
            <h4 className="text-xs font-medium text-[#65a30d] dark:text-[#bef264] uppercase tracking-wider mb-1">About This Song</h4>
            <p className="font-normal break-words [word-break:break-word] whitespace-pre-wrap">{song.description}</p>
          </div>

          {/* Full Lyrics */}
          <div className="space-y-2 min-w-0">
            <h4 className="text-xs font-medium dark:text-neutral-400 text-slate-500 uppercase tracking-wider">
              Lyrics (가사)
            </h4>
            <div className="p-5 rounded-2xl dark:bg-[#0a0a0a] dark:border-neutral-800 bg-slate-50 border-slate-200 border text-sm dark:text-neutral-200 text-slate-800 leading-relaxed whitespace-pre-line tracking-normal font-normal break-words [word-break:break-word]">
              {song.lyrics}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
