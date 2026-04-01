'use client';

import React, { useState } from 'react';

interface SecretAlertModalProps {
  isOpen: boolean;
  playerName: string;
  messages: string[]; // 서버가 몰래 주는 메시지 배열
  onClose: () => void;
}

export default function SecretAlertModal({ isOpen, playerName, messages, onClose }: SecretAlertModalProps) {
  const [isRevealed, setIsRevealed] = useState(false);

  if (!isOpen || messages.length === 0) return null;

  const handleClose = () => {
    setIsRevealed(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[200] backdrop-blur-md">
      {!isRevealed ? (
        // 1단계: 가림막 화면
        <div className="w-[500px] border-2 border-red-500/50 bg-[#0B101E] rounded-xl p-8 flex flex-col items-center animate-pulse">
          <span className="text-red-500 text-6xl mb-4">⚠️</span>
          <h2 className="text-2xl font-bold text-red-400 mb-2">1급 기밀 정보 수신</h2>
          <p className="text-white text-lg mb-6 text-center">
            <span className="text-cyan-400 font-bold">[{playerName}]</span> 외의 다른 플레이어들은<br/>잠시 눈을 감거나 고개를 돌려주세요!
          </p>
          <button 
            onClick={() => setIsRevealed(true)}
            className="px-8 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg shadow-[0_0_15px_rgba(220,38,38,0.5)] transition-all"
          >
            확인 완료, 나만 보기
          </button>
        </div>
      ) : (
        // 2단계: 실제 정보 공개 화면
        <div className="w-[500px] border-2 border-cyan-500/50 bg-[#121A2F] rounded-xl p-8 flex flex-col items-center">
           <h2 className="text-xl font-bold text-cyan-400 mb-6 border-b border-slate-600 pb-2 w-full text-center">
             비밀 알림
           </h2>
           <div className="w-full space-y-4 mb-8">
             {messages.map((msg, idx) => (
               <div key={idx} className="bg-[#1A233A] p-4 rounded-lg border border-slate-600 text-slate-200 leading-relaxed font-medium">
                 {msg}
               </div>
             ))}
           </div>
           <p className="text-xs text-slate-400 mb-4 text-center">
             이 정보를 바탕으로 거래소에서 거짓/진실 정보 거래를 시도해 보세요.
           </p>
           <button 
            onClick={handleClose}
            className="w-full py-3 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded-lg transition-all"
          >
            기밀문서 파기 (닫기)
          </button>
        </div>
      )}
    </div>
  );
}