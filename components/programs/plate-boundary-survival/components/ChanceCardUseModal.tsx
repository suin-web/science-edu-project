'use client';

import React from 'react';

interface ChanceCardUseModalProps {
  isOpen: boolean;
  card: any;
  ownerId: string;
  activePlayerId: string;
  activePlayerName: string;
  onClose: () => void;
  onUse: (card: any, ownerId: string) => void;
}

export default function ChanceCardUseModal({ isOpen, card, ownerId, activePlayerId, activePlayerName, onClose, onUse }: ChanceCardUseModalProps) {
  if (!isOpen || !card) return null;

  const handleUseClick = () => {
    // 💡 턴이 아닐 때 클릭하면 안내창 띄우기
    if (ownerId !== activePlayerId) {
      alert(`${activePlayerName}의 차례입니다.\n자신의 턴에 카드를 사용해주세요.`);
      return;
    }
    onUse(card, ownerId);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[110] backdrop-blur-sm">
      <div className="w-80 bg-[#121A2F] border-2 border-yellow-500/50 rounded-xl p-6 shadow-2xl flex flex-col items-center">
        <span className="text-yellow-400 text-sm font-bold mb-1">찬스 카드 상세</span>
        <h2 className="text-xl font-bold text-white mb-3 text-center">{card.name}</h2>
        <p className="text-sm text-slate-300 text-center mb-6 bg-slate-800/50 p-3 rounded">
          {card.desc}
        </p>
        
        <div className="flex w-full gap-2">
          <button onClick={onClose} className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded font-bold">
            닫기
          </button>
          {/* 사용하기 버튼은 항상 보이지만 턴 검사를 수행함 */}
          <button onClick={handleUseClick} className="flex-1 py-2 bg-yellow-600 hover:bg-yellow-500 text-white rounded font-bold">
            사용하기
          </button>
        </div>
      </div>
    </div>
  );
}