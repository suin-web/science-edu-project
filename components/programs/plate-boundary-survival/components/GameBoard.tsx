'use client';

import React from 'react';

interface GameBoardProps {
  playerCount: number;
  activePlayerId: string; // 💡 타겟팅 판별을 위해 현재 턴 플레이어 ID 추가
  cells: ({ name: string; isShielded: boolean } | null)[];
  evacuatingPlayers: string[]; 
  targetingModeActive: boolean; // 💡 타겟 지정 모드 여부 추가
  getTerritoryOwner: (index: number) => string;
  onCellClick: (index: number) => void;
}

export default function GameBoard({ playerCount, activePlayerId, cells, evacuatingPlayers, targetingModeActive, getTerritoryOwner, onCellClick }: GameBoardProps) {
  
  const getTerritoryColor = (ownerId: string) => {
    switch(ownerId) {
      case 'P1': return 'bg-red-500/20 hover:bg-red-500/40 border-red-500/30';
      case 'P2': return 'bg-blue-500/20 hover:bg-blue-500/40 border-blue-500/30';
      case 'P3': return 'bg-green-500/20 hover:bg-green-500/40 border-green-500/30';
      case 'P4': return 'bg-yellow-500/20 hover:bg-yellow-500/40 border-yellow-500/30';
      default: return 'bg-slate-800/20';
    }
  };

  const getEvacuationOverlayStyle = (playerId: string) => {
    if (playerCount === 4) {
      if (playerId === 'P1') return 'top-0 left-0 w-1/2 h-1/2';
      if (playerId === 'P2') return 'top-0 right-0 w-1/2 h-1/2';
      if (playerId === 'P3') return 'bottom-0 left-0 w-1/2 h-1/2';
      if (playerId === 'P4') return 'bottom-0 right-0 w-1/2 h-1/2';
    } else if (playerCount === 3) {
      if (playerId === 'P1') return 'top-0 left-0 w-full h-[30%]';
      if (playerId === 'P2') return 'top-[30%] left-0 w-full h-[40%]';
      if (playerId === 'P3') return 'bottom-0 left-0 w-full h-[30%]';
    } else if (playerCount === 2) {
      if (playerId === 'P1') return 'top-0 left-0 w-1/2 h-full';
      if (playerId === 'P2') return 'top-0 right-0 w-1/2 h-full';
    }
    return 'hidden';
  };

  return (
    <div className="relative w-full max-w-[450px] aspect-square bg-[#0B101E] border-2 border-slate-700 rounded-xl p-2 shadow-2xl flex items-center justify-center overflow-hidden">
      
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-70 pointer-events-none transition-all duration-300"
        style={{ backgroundImage: `url('/images/programs/plate-boundary-survival/map-bg${playerCount}.png')` }}
      ></div>
      
      {evacuatingPlayers.map(pId => (
        <div key={`evac-${pId}`} className={`absolute z-20 bg-red-950/60 backdrop-blur-[1px] flex items-center justify-center pointer-events-none ${getEvacuationOverlayStyle(pId)}`}>
          <span className="text-xl md:text-2xl text-white font-black bg-red-600 px-4 py-2 rounded shadow-2xl transform -rotate-12 opacity-100 whitespace-nowrap border-2 border-red-300">
            🚨 대피령 발령중
          </span>
        </div>
      ))}

      <div className="relative z-10 w-full h-full grid grid-cols-10 grid-rows-10 gap-0.5">
        {cells.map((cell, index) => {
          const owner = getTerritoryOwner(index);
          const colorClass = getTerritoryColor(owner);
          
          // 💡 타겟팅 모드이면서, 현재 플레이어의 땅이고, 건물이 이미 있는 곳만 초록색 불빛 효과
          const isTargetable = targetingModeActive && cell !== null && owner === activePlayerId;
          const targetGlowClass = isTargetable ? 'ring-2 ring-green-400 shadow-[0_0_15px_rgba(74,222,128,0.8)] z-20 animate-pulse bg-green-900/30' : '';
          
          return (
            <div
              key={index}
              onClick={() => onCellClick(index)}
              className={`w-full h-full border rounded-sm transition-all cursor-pointer flex items-center justify-center relative ${colorClass} ${targetGlowClass}`}
            >
              {cell && (
                <div className="relative w-full h-full flex items-center justify-center">
                  <span className="text-xs font-extrabold text-white z-10 drop-shadow-md whitespace-nowrap overflow-hidden">
                    {cell.name.substring(0, 2)}
                  </span>
                  {/* 💡 방어막 색상을 파란색으로 변경 */}
                  {cell.isShielded && (
                    <div className="absolute inset-0 border-[3px] border-blue-400 rounded-sm shadow-[0_0_10px_rgba(59,130,246,0.9)] pointer-events-none"></div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}