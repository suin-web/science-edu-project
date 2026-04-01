'use client';

import React from 'react';

interface GameOverModalProps {
  isOpen: boolean;
  players: any[];
}

export default function GameOverModal({ isOpen, players }: GameOverModalProps) {
  if (!isOpen) return null;

  // 💡 기획안 공식 점수 계산식: (인구 * 10) + 자금 + (기술 레벨 합 * 500)
  const scoredPlayers = players.map(p => {
    const popScore = p.pop * 10;
    const goldScore = p.gold;
    const techScore = (p.eqLevel + p.volLevel) * 500;
    const totalScore = popScore + goldScore + techScore;

    return { ...p, popScore, goldScore, techScore, totalScore };
  }).sort((a, b) => b.totalScore - a.totalScore); // 점수 내림차순 정렬

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[300] backdrop-blur-md">
      <div className="w-[600px] bg-[#0A0F1C] border-2 border-yellow-500/50 rounded-2xl p-8 shadow-[0_0_50px_rgba(234,179,8,0.3)] flex flex-col items-center">
        <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500 mb-2">
          게임 종료
        </h1>
        <p className="text-slate-400 mb-8">모든 재난을 극복하고 살아남은 최종 번영도 순위입니다.</p>

        <div className="w-full flex flex-col gap-4 mb-8">
          {scoredPlayers.map((p, index) => (
            <div key={p.id} className={`flex items-center justify-between p-4 rounded-xl border ${index === 0 ? 'bg-yellow-900/30 border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.2)]' : 'bg-[#121A2F] border-slate-700'}`}>
              <div className="flex items-center gap-4">
                <span className={`text-2xl font-bold ${index === 0 ? 'text-yellow-400' : 'text-slate-400'}`}>
                  {index + 1}위
                </span>
                <div>
                  <h3 className={`font-bold ${index === 0 ? 'text-yellow-300 text-lg' : 'text-white'}`}>{p.name}</h3>
                  <div className="text-xs text-slate-400 flex gap-2 mt-1">
                    <span>인구: {p.pop} ({p.popScore}점)</span>
                    <span>|</span>
                    <span>자금: {p.gold}G ({p.goldScore}점)</span>
                    <span>|</span>
                    <span>기술Lv합: {p.eqLevel + p.volLevel} ({p.techScore}점)</span>
                  </div>
                </div>
              </div>
              <div className={`text-2xl font-mono font-bold ${index === 0 ? 'text-yellow-400' : 'text-cyan-400'}`}>
                {p.totalScore.toLocaleString()} 점
              </div>
            </div>
          ))}
        </div>

        <button 
          onClick={() => window.location.reload()}
          className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold rounded-xl transition-all shadow-lg text-lg"
        >
          새로운 게임 시작하기
        </button>
      </div>
    </div>
  );
}