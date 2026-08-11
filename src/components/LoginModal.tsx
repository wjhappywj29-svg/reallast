import React, { useState } from 'react';
import { X, Sparkles, Lock, Mail, Shield } from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (username: string) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = email ? email.split('@')[0] : 'NAVI Fan';
    onLoginSuccess(name);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-[#111] border border-neutral-800 rounded-3xl p-6 sm:p-8 shadow-2xl text-white">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-full bg-[#bef264]/10 border border-[#bef264]/30 flex items-center justify-center mx-auto mb-3 text-[#bef264]">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold font-display tracking-wider uppercase">NAVI FAN CLUB LOGIN</h2>
          <p className="text-xs text-neutral-400 mt-1">
            나비의 노래책에 로그인하고 최애곡 북마크 및 신곡 신청을 진행해보세요.
          </p>
        </div>

        {/* Social Login Quick Options */}
        <div className="space-y-2.5 mb-6">
          <button
            onClick={() => {
              onLoginSuccess('Butterfly_Google');
              onClose();
            }}
            className="w-full py-3 px-4 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs font-bold text-neutral-200 transition-all flex items-center justify-center gap-2"
          >
            <span className="text-red-400 font-black">G</span> Google 계정으로 계속하기
          </button>
          <button
            onClick={() => {
              onLoginSuccess('Navi_KakaoFan');
              onClose();
            }}
            className="w-full py-3 px-4 rounded-xl bg-[#fee500]/90 hover:bg-[#fee500] text-black text-xs font-bold transition-all flex items-center justify-center gap-2"
          >
            <span className="font-black">K</span> 카카오 1초 로그인
          </button>
        </div>

        <div className="relative flex items-center justify-center mb-6">
          <div className="border-t border-neutral-800 w-full"></div>
          <span className="bg-[#111] px-3 text-[10px] font-bold text-neutral-500 uppercase tracking-wider absolute">
            OR EMAIL
          </span>
        </div>

        {/* Email Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-neutral-400 mb-1">이메일 주소</label>
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-neutral-500 absolute left-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="navi_fan@example.com"
                className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#bef264] text-white text-xs rounded-xl py-3 pl-10 pr-4 outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-400 mb-1">비밀번호</label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#bef264] text-white text-xs rounded-xl py-3 pl-10 pr-4 outline-none transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#bef264] text-black font-bold text-xs uppercase tracking-wider hover:bg-white transition-all mt-2"
          >
            로그인하기
          </button>
        </form>
      </div>
    </div>
  );
};
