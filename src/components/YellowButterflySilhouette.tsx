import React from 'react';
import { motion } from 'motion/react';

interface Props {
  className?: string;
  size?: 'small' | 'large';
}

export const YellowButterflySilhouette: React.FC<Props> = ({ className = '', size = 'large' }) => {
  return (
    <div className={`relative w-full h-full flex items-center justify-center overflow-hidden bg-[#090a09] rounded-2xl border border-amber-500/30 shadow-2xl ${className}`}>
      {/* Background Soft Yellow Radial Glow */}
      <div className="absolute w-72 h-72 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute w-36 h-36 bg-yellow-300/20 rounded-full blur-xl pointer-events-none animate-pulse" />

      {/* Floating Gentle Particle Lights */}
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1.5 h-1.5 rounded-full bg-yellow-300 shadow-[0_0_8px_#fde047]"
          style={{
            top: `${18 + (i * 13) % 60}%`,
            left: `${12 + (i * 21) % 75}%`,
          }}
          animate={{
            y: [-6, 6, -6],
            opacity: [0.3, 0.8, 0.3],
          }}
          transition={{
            duration: 2.5 + (i % 3),
            repeat: Infinity,
            ease: 'easeInOut',
            delay: i * 0.3,
          }}
        />
      ))}

      {/* Pure Yellow Butterfly Silhouette Group */}
      <motion.div
        className="relative z-10 flex items-center justify-center"
        animate={{
          y: [-5, 5, -5],
          rotate: [-1, 1, -1],
        }}
        transition={{
          duration: 3.5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <div className={`relative flex items-center justify-center ${size === 'small' ? 'w-10 h-10' : 'w-48 h-36'}`}>
          <svg
            viewBox="0 0 200 160"
            className="w-full h-full drop-shadow-[0_0_24px_rgba(250,204,21,0.9)]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="yellowSilhouette" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffca" />
                <stop offset="40%" stopColor="#fde047" />
                <stop offset="80%" stopColor="#facc15" />
                <stop offset="100%" stopColor="#eab308" />
              </linearGradient>

              <filter id="yellowGlowFilter" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            <g filter="url(#yellowGlowFilter)">
              {/* Left Wings Silhouette */}
              <motion.path
                d="M 100 80 
                   C 80 20, 20 10, 10 50 
                   C 2 80, 50 100, 85 90 
                   C 55 110, 25 145, 45 152 
                   C 70 160, 95 125, 100 80 Z"
                fill="url(#yellowSilhouette)"
                animate={{ rotateY: [0, 18, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: '100px 80px' }}
              />

              {/* Right Wings Silhouette */}
              <motion.path
                d="M 100 80 
                   C 120 20, 180 10, 190 50 
                   C 198 80, 150 100, 115 90 
                   C 145 110, 175 145, 155 152 
                   C 130 160, 105 125, 100 80 Z"
                fill="url(#yellowSilhouette)"
                animate={{ rotateY: [0, -18, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: '100px 80px' }}
              />

              {/* Antennas Silhouette */}
              <path
                d="M 98 62 Q 92 40, 86 33 M 102 62 Q 108 40, 114 33"
                stroke="#fef08a"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="86" cy="33" r="2.5" fill="#fef08a" />
              <circle cx="114" cy="33" r="2.5" fill="#fef08a" />

              {/* Center Body */}
              <ellipse cx="100" cy="80" rx="3.5" ry="18" fill="#fde047" />
            </g>
          </svg>
        </div>
      </motion.div>
    </div>
  );
};
