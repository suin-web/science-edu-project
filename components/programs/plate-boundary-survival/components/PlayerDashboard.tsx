'use client';

import React from 'react';

interface Player {
  id: string;
  name: string;
  gold: number;
  pop: number;
  tech: number;
  boundary?: string;
  chanceCards: any[]; 
}

interface PlayerDashboardProps {
  players: Player[];
  activePlayerId: string; // 💡 현재 턴인 플레이어 ID 추가
  onCardClick: (ownerId: string, card: any, cardIndex: number) => void;
}

export default function PlayerDashboard({ players, activePlayerId, onCardClick }: PlayerDashboardProps) {
  return (
    <div className="w-56 flex flex-col gap-3">
      {players.map((player) => {
        // 💡 현재 턴인지 판별하여 테두리 강조 효과 적용
        const isActive = player.id === activePlayerId;
        const borderClass = isActive 
          ? 'border-2 border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)] bg-[#1A233A]' 
          : 'border border-slate-700 bg-[#1A233A] opacity-80';

        return (
          <div key={player.id} className={`rounded-xl p-3 transition-all duration-300 ${borderClass}`}>
            <h3 className={`${isActive ? 'text-cyan-300' : 'text-cyan-500'} text-sm font-bold mb-2 border-b border-slate-600 pb-1 flex flex-col`}>
              {player.name} {isActive && <span className="text-xs animate-pulse inline-block ml-1">◀ 내 턴</span>}
              <span className="text-xs text-slate-400 font-normal mt-0.5">
                [{player.boundary}]
              </span>
            </h3>
            <div className="text-xs text-slate-300 space-y-1 mt-2">
              <div className="flex justify-between">
                <span>자금:</span> <span className="text-yellow-400 font-mono">{player.gold} G</span>
              </div>
              <div className="flex justify-between">
                <span>인구:</span> <span className="text-green-400 font-mono">{player.pop} 명</span>
              </div>
              <div className="flex justify-between">
                <span>연구:</span> <span className="text-purple-400 font-mono">{player.tech} Pts</span>
              </div>
            </div>
            
            <div className="mt-3 flex flex-wrap gap-1">
              {player.chanceCards.length === 0 ? (
                 <span className="text-[10px] bg-slate-800 px-2 py-1 rounded text-slate-500">보유 카드 없음</span>
              ) : (
                player.chanceCards.map((card, idx) => (
                  <button 
                    key={idx} 
                    onClick={() => onCardClick(player.id, card, idx)}
                    className="text-[10px] bg-yellow-900/40 border border-yellow-700/50 hover:bg-yellow-700/60 px-1.5 py-0.5 rounded text-yellow-400 truncate max-w-full transition-colors cursor-pointer"
                  >
                    {card.name}
                  </button>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}