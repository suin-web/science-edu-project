'use client';

import React, { useState } from 'react';
import GameBoard from './components/GameBoard';
import ActionPanel from './components/ActionPanel';
import PlayerDashboard from './components/PlayerDashboard';
import CardModal from './components/CardModal'; // 카드 모달 가져오기

export default function PlateBoundaryMain() {
  const [currentTurn, setCurrentTurn] = useState(1);
  const maxTurn = 15; 
  
  // 카드 모달 상태 관리
  const [isCardOpen, setIsCardOpen] = useState(false);

  return (
    <div className="w-full max-w-7xl h-[85vh] bg-[#121A2F] border border-slate-700/50 rounded-2xl shadow-2xl p-6 flex flex-col text-white relative">
      
      <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-700/50">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse"></div>
          <h1 className="text-2xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
            익스트림 시티: 판 경계에서 살아남기
          </h1>
          {/* 테스트용 버튼 (나중엔 지울 거야) */}
          <button onClick={() => setIsCardOpen(true)} className="ml-4 px-3 py-1 bg-red-600 rounded text-sm font-bold">
            재해 카드 뽑기 테스트
          </button>
        </div>
        <div className="px-6 py-2 bg-[#0A0F1C] border border-slate-600 rounded-full font-mono text-lg shadow-inner">
          <span className="text-slate-400 text-sm mr-2">턴수</span>
          <span className="text-blue-400 font-bold">{currentTurn}</span>
          <span className="text-slate-500"> / {maxTurn}</span>
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="flex-1 flex justify-center items-center">
          <GameBoard />
          <PlayerDashboard />
        </div>
        <ActionPanel />
      </div>

      {/* 카드 모달 렌더링 */}
      <CardModal 
        isOpen={isCardOpen}
        type="disaster"
        title="규모 8.0 강진 발생"
        description="특정 지역(수렴형 경계) 강타. 내진 설계가 없다면 해당 지역 건물 50% 파괴."
        onClose={() => setIsCardOpen(false)}
      />

    </div>
  );
}