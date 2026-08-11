import React from 'react';
import { Song } from '../types';
import { ExternalLink, Youtube, Tv, Coffee } from 'lucide-react';

interface NaviScopeProps {
  songs: Song[];
  onPlaySong: (song: Song) => void;
}

export const NaviScope: React.FC<NaviScopeProps> = ({ songs }) => {
  return (
    <div className="w-full px-6 sm:px-10 py-10 dark:bg-black bg-slate-50 min-h-screen dark:text-white text-slate-900 transition-colors duration-300">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Scope Header */}
        <div className="border-b dark:border-neutral-800 border-slate-200 pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#bef264] animate-ping"></span>
              <span className="text-xs font-bold uppercase tracking-widest text-[#84cc16] dark:text-[#bef264] font-display">
                ABOUT NAVI
              </span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold font-display tracking-wider dark:text-white text-slate-900 uppercase leading-snug">
              ARTIST PROFILE & CHANNELS
            </h1>
            <p className="dark:text-neutral-400 text-slate-600 text-sm sm:text-base mt-2 max-w-2xl">
              나비(NAVI)의 프로필, 라이브 방송국, 공식 팬카페 및 나비 유튜브 채널 안내.
            </p>
          </div>
        </div>

        {/* Top Row: 3 Primary Cards (Profile, SOOP, Fan Cafe) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Main Visual Profile */}
          <div className="rounded-3xl dark:bg-[#121212] dark:border-neutral-800 bg-white border-slate-200 border overflow-hidden p-7 flex flex-col justify-between min-h-[380px] shadow-lg relative">
            <div className="relative z-10">
              <span className="px-3.5 py-1.5 rounded-full bg-[#bef264]/20 text-[#65a30d] dark:text-[#bef264] border border-[#bef264]/40 text-xs font-bold uppercase tracking-wider">
                ARTIST PROFILE
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold mt-5 font-display tracking-wide dark:text-white text-slate-900">
                NAVI (나비)
              </h2>
              <p className="dark:text-neutral-300 text-slate-700 font-medium text-base mt-4 leading-relaxed">
                나비입니다. 네 그렇습니다
              </p>
            </div>

            <div className="relative z-10 grid grid-cols-3 gap-2 pt-6 border-t dark:border-neutral-800/80 border-slate-200 mt-6 text-center">
              <div className="dark:bg-black/60 dark:border-white/5 bg-slate-100 border-slate-200 p-2.5 rounded-2xl border">
                <p className="text-xs dark:text-neutral-500 text-slate-500 font-bold">SONGS</p>
                <p className="text-base sm:text-lg font-black text-[#65a30d] dark:text-[#bef264] font-mono mt-0.5">{songs.length}</p>
              </div>
              <div className="dark:bg-black/60 dark:border-white/5 bg-slate-100 border-slate-200 p-2.5 rounded-2xl border">
                <p className="text-xs dark:text-neutral-500 text-slate-500 font-bold">BIRTH DAY</p>
                <p className="text-xs sm:text-sm font-black dark:text-white text-slate-900 font-mono mt-0.5">2002.02.22</p>
              </div>
              <div className="dark:bg-black/60 dark:border-white/5 bg-slate-100 border-slate-200 p-2.5 rounded-2xl border">
                <p className="text-xs dark:text-neutral-500 text-slate-500 font-bold">FAN</p>
                <p className="text-sm sm:text-base font-black text-[#65a30d] dark:text-[#bef264] font-mono mt-0.5">츄르</p>
              </div>
            </div>
          </div>

          {/* 방송국 (SOOP Live Station) */}
          <div className="rounded-3xl dark:bg-[#121212] dark:border-neutral-800 bg-white border-slate-200 border p-7 flex flex-col justify-between space-y-6 hover:border-slate-300 dark:hover:border-neutral-700 transition-all shadow-lg min-h-[380px]">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-500">
                    <Tv className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold font-display uppercase tracking-wider dark:text-white text-slate-900">
                    방송국
                  </h3>
                </div>
                <span className="px-3 py-1 bg-blue-500/20 text-blue-600 dark:text-blue-400 font-bold rounded-full text-xs tracking-wider">
                  SOOP LIVE
                </span>
              </div>

              <div className="p-4 rounded-2xl dark:bg-neutral-900/80 dark:border-neutral-800 bg-slate-100 border-slate-200 border space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="dark:text-neutral-400 text-slate-500 font-medium">채널명</span>
                  <span className="font-bold dark:text-white text-slate-900">나비의 방송국</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="dark:text-neutral-400 text-slate-500 font-medium">플랫폼</span>
                  <span className="font-bold text-blue-500">SOOP (숲)</span>
                </div>
              </div>
            </div>

            <a
              href="https://www.sooplive.com/station/navixx"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-4 px-5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20 active:scale-[0.98]"
            >
              <span>SOOP 방송국 바로가기</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          {/* 팬카페 (Naver Cafe) */}
          <div className="rounded-3xl dark:bg-[#121212] dark:border-neutral-800 bg-white border-slate-200 border p-7 flex flex-col justify-between space-y-6 hover:border-slate-300 dark:hover:border-neutral-700 transition-all shadow-lg min-h-[380px]">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500">
                    <Coffee className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold font-display uppercase tracking-wider dark:text-white text-slate-900">
                    팬카페
                  </h3>
                </div>
                <span className="px-3 py-1 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold rounded-full text-xs tracking-wider">
                  NAVER CAFE
                </span>
              </div>

              <p className="text-sm dark:text-neutral-300 text-slate-600 leading-relaxed">
                빕어 공식 팬카페 - 빕페
              </p>

              <div className="p-4 rounded-2xl dark:bg-neutral-900/80 dark:border-neutral-800 bg-slate-100 border-slate-200 border space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="dark:text-neutral-400 text-slate-500 font-medium">카페명</span>
                  <span className="font-bold dark:text-white text-slate-900">빕어 공식 팬카페 - 빕페</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="dark:text-neutral-400 text-slate-500 font-medium">플랫폼</span>
                  <span className="font-bold text-emerald-500">Naver Cafe</span>
                </div>
              </div>
            </div>

            <a
              href="https://cafe.naver.com/bver99"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-4 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/20 active:scale-[0.98]"
            >
              <span>팬카페 바로가기</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Bottom Row: 2 YouTube Cards (Main YT & Scope YT) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* 나비 유튜브 (Main YouTube Channel) */}
          <div className="rounded-3xl dark:bg-[#121212] dark:border-neutral-800 bg-white border-slate-200 border p-7 flex flex-col justify-between space-y-6 hover:border-slate-300 dark:hover:border-neutral-700 transition-all shadow-lg min-h-[280px]">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-purple-500/10 border border-purple-500/30 text-purple-500">
                    <Youtube className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold font-display uppercase tracking-wider dark:text-white text-slate-900">
                    나비 유튜브
                  </h3>
                </div>
                <span className="px-3 py-1 bg-purple-500/20 text-purple-600 dark:text-purple-400 font-bold rounded-full text-xs tracking-wider">
                  YOUTUBE
                </span>
              </div>

              <div className="p-4 rounded-2xl dark:bg-neutral-900/80 dark:border-neutral-800 bg-slate-100 border-slate-200 border space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="dark:text-neutral-400 text-slate-500 font-medium">채널명</span>
                  <span className="font-bold dark:text-white text-slate-900">나비 NAVI</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="dark:text-neutral-400 text-slate-500 font-medium">플랫폼</span>
                  <span className="font-bold text-purple-500">YouTube</span>
                </div>
              </div>
            </div>

            <a
              href="https://www.youtube.com/channel/UCxeVqfM1romE_58xpce-_7Q"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-4 px-5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-purple-900/20 active:scale-[0.98]"
            >
              <span>나비 유튜브 바로가기</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          {/* 나비의 스코프 (Scope YouTube Channel) */}
          <div className="rounded-3xl dark:bg-[#121212] dark:border-neutral-800 bg-white border-slate-200 border p-7 flex flex-col justify-between space-y-6 hover:border-slate-300 dark:hover:border-neutral-700 transition-all shadow-lg min-h-[280px]">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-500">
                    <Youtube className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold font-display uppercase tracking-wider dark:text-white text-slate-900">
                    나비의 스코프
                  </h3>
                </div>
                <span className="px-3 py-1 bg-red-500/20 text-red-600 dark:text-red-400 font-bold rounded-full text-xs tracking-wider">
                  SCOPE YT
                </span>
              </div>

              <div className="p-4 rounded-2xl dark:bg-neutral-900/80 dark:border-neutral-800 bg-slate-100 border-slate-200 border space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="dark:text-neutral-400 text-slate-500 font-medium">채널명</span>
                  <span className="font-bold dark:text-white text-slate-900">나비의 스코프</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="dark:text-neutral-400 text-slate-500 font-medium">플랫폼</span>
                  <span className="font-bold text-red-500">YouTube</span>
                </div>
              </div>
            </div>

            <a
              href="https://www.youtube.com/@%EB%82%98%EB%B9%84%EC%9D%98%EC%8A%A4%EC%BD%94%ED%94%84"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-4 px-5 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-900/20 active:scale-[0.98]"
            >
              <span>나비의 스코프 바로가기</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

