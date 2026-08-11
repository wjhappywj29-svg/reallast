import React from 'react';

export const Hero: React.FC = () => {
  return (
    <section className="relative w-full min-h-[calc(100vh-80px)] flex flex-col items-center justify-center px-6 py-12 dark:bg-black bg-slate-100 transition-colors duration-300">
      {/* Subtle radial glow background effect */}
      <div className="absolute inset-0 pointer-events-none dark:bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.025)_0%,_transparent_70%)]"></div>

      <div className="max-w-5xl mx-auto relative z-10 text-center flex flex-col items-center justify-center">
        {/* Main Title */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-[6.5rem] font-bold tracking-wider dark:text-white text-slate-900 uppercase font-display leading-tight select-none">
          NAVI'S SONGBOOK
        </h1>

        {/* Small Lime Accent Bar */}
        <div className="w-8 sm:w-10 h-1 bg-[#bef264] rounded-full my-6 sm:my-8 shadow-[0_0_12px_rgba(190,242,100,0.6)]"></div>

        {/* Subtitle */}
        <p className="text-sm sm:text-base md:text-lg font-normal dark:text-neutral-200 text-slate-700 tracking-widest">
          나비의 노래책
        </p>
      </div>
    </section>
  );
};


