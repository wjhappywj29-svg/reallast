import React, { useEffect, useRef, useState } from 'react';
import { Song } from '../types';
import { audioSynth } from '../utils/audioSynth';
import { SafeImage } from './SafeImage';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Volume2, 
  VolumeX, 
  Repeat, 
  FileText, 
  X,
  Music 
} from 'lucide-react';

interface AudioPlayerProps {
  currentSong: Song | null;
  isPlaying: boolean;
  onPlayPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onOpenLyrics: (song: Song) => void;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  currentSong,
  isPlaying,
  onPlayPause,
  onNext,
  onPrev,
  onOpenLyrics,
}) => {
  const [progress, setProgress] = useState(0);
  const [currentTimeStr, setCurrentTimeStr] = useState('00:00');
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoop, setIsLoop] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Synth Audio Playback Effect
  useEffect(() => {
    if (currentSong && isPlaying) {
      audioSynth.play(currentSong.audioFreqs);
    } else {
      audioSynth.pause();
    }
  }, [currentSong, isPlaying]);

  // Volume Effect
  useEffect(() => {
    audioSynth.setVolume(isMuted ? 0 : volume);
  }, [volume, isMuted]);

  // Progress Timer
  useEffect(() => {
    let interval: number;
    if (isPlaying && currentSong) {
      interval = window.setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            if (isLoop) {
              return 0;
            } else {
              onNext();
              return 0;
            }
          }
          return prev + 0.5;
        });
      }, 500);
    }
    return () => clearInterval(interval);
  }, [isPlaying, currentSong, isLoop, onNext]);

  // Update time string
  useEffect(() => {
    if (!currentSong) return;
    const totalSecs = currentSong.durationSeconds;
    const currentSecs = Math.floor((progress / 100) * totalSecs);
    const mins = Math.floor(currentSecs / 60);
    const secs = currentSecs % 60;
    setCurrentTimeStr(`${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`);
  }, [progress, currentSong]);

  // Canvas Soundwave Spectrum Visualizer Animation
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (isPlaying) {
        const data = audioSynth.getAnalyserData();
        const barWidth = 3;
        const gap = 2;
        const count = Math.min(16, Math.floor(canvas.width / (barWidth + gap)));

        for (let i = 0; i < count; i++) {
          const val = data[i] || Math.floor(Math.random() * 80 + 20);
          const height = (val / 255) * canvas.height * 0.9;
          const x = i * (barWidth + gap);
          const y = canvas.height - height;

          ctx.fillStyle = '#bef264';
          ctx.fillRect(x, y, barWidth, height);
        }
      } else {
        // Flat dormant line
        ctx.fillStyle = '#333333';
        ctx.fillRect(0, canvas.height / 2 - 1, canvas.width, 2);
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [isPlaying]);

  if (!currentSong) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-[#0d0d0d]/95 backdrop-blur-xl border-t border-neutral-800 text-white py-3 px-4 sm:px-8 transition-all duration-300">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* Left: Album Cover & Track Details */}
        <div className="flex items-center gap-3 min-w-0 w-1/4">
          <SafeImage
            src={currentSong.coverImage}
            alt={currentSong.title}
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-lg object-cover border border-neutral-800 shrink-0"
          />
          <div className="min-w-0 hidden sm:block">
            <h4 className="text-sm font-bold truncate text-white">{currentSong.title}</h4>
            <p className="text-xs text-neutral-400 truncate">{currentSong.artist}</p>
          </div>
        </div>

        {/* Center: Audio Controls & Progress Bar */}
        <div className="flex flex-col items-center gap-1.5 flex-1 max-w-xl">
          {/* Main Control Buttons */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsLoop(!isLoop)}
              className={`p-1.5 rounded-full text-xs transition-colors ${
                isLoop ? 'text-[#bef264]' : 'text-neutral-500 hover:text-white'
              }`}
              title="반복 재생"
            >
              <Repeat className="w-4 h-4" />
            </button>

            <button
              onClick={onPrev}
              className="text-neutral-400 hover:text-white transition-colors"
              aria-label="이전 곡"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              onClick={onPlayPause}
              className="w-9 h-9 rounded-full bg-[#bef264] text-black flex items-center justify-center hover:bg-white transition-all shadow-md"
              aria-label={isPlaying ? '일시정지' : '재생'}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>

            <button
              onClick={onNext}
              className="text-neutral-400 hover:text-white transition-colors"
              aria-label="다음 곡"
            >
              <SkipForward className="w-5 h-5" />
            </button>

            {/* Soundwave Canvas Spectrum Visualizer */}
            <canvas
              ref={canvasRef}
              width={80}
              height={20}
              className="hidden md:block ml-2 opacity-80"
            />
          </div>

          {/* Progress Time Slider */}
          <div className="w-full flex items-center gap-2 text-[11px] font-mono text-neutral-400">
            <span>{currentTimeStr}</span>
            <input
              type="range"
              min="0"
              max="100"
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-[#bef264]"
            />
            <span>{currentSong.duration}</span>
          </div>
        </div>

        {/* Right: Volume & Lyrics Button */}
        <div className="flex items-center justify-end gap-3 w-1/4">
          <button
            onClick={() => onOpenLyrics(currentSong)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs font-medium text-neutral-300 hover:text-[#bef264] transition-all"
            title="가사 보기"
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">가사</span>
          </button>

          <div className="hidden lg:flex items-center gap-2">
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="text-neutral-400 hover:text-white"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-16 h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-[#bef264]"
            />
          </div>
        </div>

      </div>
    </div>
  );
};
