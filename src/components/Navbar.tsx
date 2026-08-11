import React from 'react';
import { NavTab } from '../types';
import { Sun, Moon, ShieldCheck } from 'lucide-react';

interface NavbarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
}) => {
  const tabs: NavTab[] = ['SONGBOOK', 'ABOUT', 'ADMIN'];

  return (
    <header className="sticky top-0 z-40 dark:bg-black/80 bg-white/80 backdrop-blur-md border-b dark:border-white/5 border-slate-200 px-6 sm:px-10 py-4 transition-all duration-300">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left Logo */}
        <div 
          onClick={() => onTabChange('SONGBOOK')}
          className="cursor-pointer flex items-center gap-2 group shrink-0"
        >
          <span className="text-2xl sm:text-3xl font-bold tracking-widest dark:text-white text-slate-900 font-display transition-transform group-hover:scale-105">
            NAVI
          </span>
          <span className="inline-block w-2 h-2 rounded-full bg-[#bef264] animate-pulse"></span>
        </div>

        {/* Center Nav Links */}
        <nav className="flex items-center gap-3 sm:gap-8">
          {tabs.map((tab) => {
            const isActive = activeTab === tab;
            const isAdmin = tab === 'ADMIN';

            return (
              <button
                key={tab}
                onClick={() => onTabChange(tab)}
                className={`relative text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors duration-200 py-1 flex items-center gap-1.5 ${
                  isActive
                    ? 'dark:text-white text-slate-900 lime-underline font-extrabold'
                    : 'dark:text-neutral-400 dark:hover:text-neutral-200 text-slate-500 hover:text-slate-900'
                }`}
              >
                {isAdmin && <ShieldCheck className="w-3.5 h-3.5 text-[#65a30d] dark:text-[#bef264]" />}
                <span>{tab}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Action - Theme Toggle Button */}
        <button
          onClick={onToggleTheme}
          className="flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full border text-xs font-bold transition-all duration-200 shrink-0 shadow-sm active:scale-95 dark:bg-neutral-900 dark:hover:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-200 bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
          title={theme === 'dark' ? '라이트 모드로 변경' : '다크 모드로 변경'}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-400 fill-amber-400/20 animate-spin-slow" />
              <span className="hidden sm:inline tracking-wider font-mono">LIGHT</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-indigo-600 fill-indigo-600/20" />
              <span className="hidden sm:inline tracking-wider font-mono">DARK</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
