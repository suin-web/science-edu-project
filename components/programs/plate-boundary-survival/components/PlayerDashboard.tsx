'use client';

import React from 'react';

// 화면에 띄워볼 임시 플레이어 데이터 4명
const mockPlayers = [
  { id: 'P1', name: '플레이어 1', gold: 1000, pop: 500, tech: 0 },
  { id: 'P2', name: '플레이어 2', gold: 1000, pop: 500, tech: 0 },
  { id: 'P3', name: '플레이어 3', gold: 1000, pop: 500, tech: 0 },
  { id: 'P4', name: '플레이어 4', gold: 1000, pop: 500, tech: 0 },
];

export default function PlayerDashboard() {
  return (
    // 세로로 나열하기 위해 flex-col 사용
    <div className="w-64 flex flex-col gap-3 ml-8">
      {mockPlayers.map((player) => (
        <div key={player.id} className="bg-[#1A233A] border border-slate-700 rounded-xl p-4 shadow-lg">
          {/* 플레이어 이름 */}
          <h3 className="text-cyan-400 font-bold mb-2 border-b border-slate-600 pb-1">
            {player.name}
          </h3>
          
          {/* 자원 정보 */}
          <div className="text-sm text-slate-300 space-y-1">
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
          
          {/* 하단 아이콘 자리 (찬스카드, 보유기술) */}
          <div className="mt-3 flex gap-2 text-[10px]">
             <span className="bg-slate-700 px-2 py-1 rounded text-slate-300">찬스 0장</span>
             <span className="bg-slate-700 px-2 py-1 rounded text-slate-300">기술 0개</span>
          </div>
        </div>
      ))}
    </div>
  );
}