'use client';

import React from 'react';

interface ActionPanelProps {
  onOpenTech: () => void;
  onOpenTrade: () => void;
  onEvacuate: () => void; // 💡 긴급 대피령 함수 추가
  onNextTurn: () => void;
}

export default function ActionPanel({ onOpenTech, onOpenTrade, onEvacuate, onNextTurn }: ActionPanelProps) {
  return (
    <div className="w-full flex justify-center gap-4 mt-6">
      <button onClick={onOpenTech} className="px-6 py-3 bg-[#1A233A] border border-purple-500 text-purple-400 rounded-lg hover:bg-purple-900/50 transition-colors font-bold shadow-md">
        연구하기
      </button>
      <button onClick={onOpenTrade} className="px-6 py-3 bg-[#1A233A] border border-green-500 text-green-400 rounded-lg hover:bg-green-900/50 transition-colors font-bold shadow-md">
        협력하기
      </button>
      {/* 💡 긴급 대피령 버튼 신설 */}
      <button onClick={onEvacuate} className="px-6 py-3 bg-red-950/80 border border-red-500 text-red-400 rounded-lg hover:bg-red-800 transition-colors font-bold shadow-md flex items-center gap-2">
        긴급 대피령 발령
      </button>
      
      <button onClick={onNextTurn} className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors font-bold shadow-[0_0_15px_rgba(59,130,246,0.5)] ml-4">
        완료 (턴 넘기기)
      </button>
    </div>
  );
}