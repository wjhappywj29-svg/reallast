import React from 'react';
import { Song } from '../types';
import { Sparkles } from 'lucide-react';
import { SafeImage } from './SafeImage';

interface SongCardProps {
  song: Song;
  onOpenDetails: (song: Song) => void;
}

export const SongCard: React.FC<SongCardProps> = ({
  song,
  onOpenDetails,
}) => {
  return (
    <div 
      onClick={() => onOpenDetails(song)}
      className="group relative dark:bg-[#121212] dark:hover:bg-[#181818] bg-white hover:bg-slate-50 border dark:border-neutral-800/80 dark:hover:border-neutral-700 border-slate-200 hover:border-slate-300 rounded-2xl overflow-hidden transition-all duration-300 flex flex-col justify-between shadow-sm hover:shadow-md cursor-pointer"
    >
      {/* Cover Image Container */}
      <div className="relative aspect-square w-full dark:bg-neutral-900 bg-slate-200 overflow-hidden">
        <SafeImage
          src={song.coverImage}
          alt={song.title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover grayscale opacity-85 group-hover:grayscale-0 group-hover:scale-105 group-hover:opacity-100 transition-all duration-500"
        />

        {/* Genre Tag Overlay */}
        <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-normal tracking-wide uppercase text-neutral-300 border border-white/10">
          {song.genre}
        </div>
      </div>

      {/* Card Details Footer */}
      <div className="p-4 dark:bg-[#121212] bg-white">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-medium truncate dark:text-white text-slate-900 tracking-tight leading-snug">
            {song.title}
          </h3>
          <p className="text-xs sm:text-sm font-normal dark:text-[#bef264] text-[#65a30d] truncate mt-1">
            {song.artist}
          </p>
        </div>
      </div>
    </div>
  );
};
