import React, { useState } from 'react';
import { X, Music2, Send, CheckCircle2 } from 'lucide-react';

interface SongRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitRequest: (request: { songTitle: string; artistName: string; reason: string }) => void;
}

export const SongRequestModal: React.FC<SongRequestModalProps> = ({
  isOpen,
  onClose,
  onSubmitRequest,
}) => {
  const [songTitle, setSongTitle] = useState('');
  const [artistName, setArtistName] = useState('');
  const [reason, setReason] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!songTitle || !artistName) return;

    onSubmitRequest({ songTitle, artistName, reason });
    setIsSubmitted(true);
    setTimeout(() => {
      setIsSubmitted(false);
      setSongTitle('');
      setArtistName('');
      setReason('');
      onClose();
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg bg-[#111] border border-neutral-800 rounded-3xl p-6 sm:p-8 shadow-2xl text-white">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {isSubmitted ? (
          <div className="text-center py-8 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-[#bef264] mx-auto animate-bounce" />
            <h3 className="text-xl font-bold font-display uppercase">신청 완료!</h3>
            <p className="text-xs text-neutral-400">
              NAVI의 다음 방송 커버 라이브 리스트 후보에 등록되었습니다.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 rounded-2xl bg-[#bef264]/10 text-[#bef264] border border-[#bef264]/30">
                <Music2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold font-display tracking-wider uppercase">
                  NAVI 신곡 커버 신청하기
                </h2>
                <p className="text-xs text-neutral-400 mt-0.5">
                  NAVI가 라이브 방송에서 불러줬으면 하는 노래를 추천해 주세요!
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-neutral-300 mb-1">
                  신청 곡 제목 <span className="text-[#bef264]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={songTitle}
                  onChange={(e) => setSongTitle(e.target.value)}
                  placeholder="예: 사건의 지평선, 밤편지, Ditto"
                  className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#bef264] text-white text-xs rounded-xl py-3 px-4 outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 mb-1">
                  원곡 아티스트 <span className="text-[#bef264]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={artistName}
                  onChange={(e) => setArtistName(e.target.value)}
                  placeholder="예: 윤하, 아이유, NewJeans"
                  className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#bef264] text-white text-xs rounded-xl py-3 px-4 outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 mb-1">
                  추천 이유 / 응원 메시지 (선택)
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="NAVI의 독보적인 음색으로 들으면 꼭 잘 어울릴 것 같아요!"
                  className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#bef264] text-white text-xs rounded-xl py-3 px-4 outline-none transition-all resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#bef264] text-black font-bold text-xs uppercase tracking-wider hover:bg-white transition-all flex items-center justify-center gap-2 mt-2"
              >
                <Send className="w-4 h-4" />
                <span>신청서 제출하기</span>
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
