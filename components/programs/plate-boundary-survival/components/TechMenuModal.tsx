'use client';

import React from 'react';

interface TechMenuModalProps {
  isOpen: boolean;
  currentPlayerTech: number;
  eqLevel: number;
  volLevel: number;
  onClose: () => void;
  onUpgrade: (techType: 'earthquake' | 'volcano', level: number, cost: number) => void;
}

// 💡 비용을 45, 90, 120으로 수정
const techData = {
  earthquake: [
    { level: 1, name: "간이 지진계 설치", cost: 45, desc: "1~5턴 전 경고" },
    { level: 2, name: "지진계 설치", cost: 90, desc: "가짜 전조 판별 및 1~2턴 전 경고" },
    { level: 3, name: "내진 설계", cost: 120, desc: "주거 단지/연구소 파괴 1회 면제" },
  ],
  volcano: [
    { level: 1, name: "간이 관측소 설치", cost: 45, desc: "1~5턴 전 경고" },
    { level: 2, name: "화산 가스 관측소", cost: 90, desc: "가짜 전조 판별 및 1~2턴 전 경고" },
    { level: 3, name: "화산재 대피소", cost: 120, desc: "인구 감소 완벽 방어 (건물 파괴)" },
  ]
};

export default function TechMenuModal({ isOpen, currentPlayerTech, eqLevel, volLevel, onClose, onUpgrade }: TechMenuModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] backdrop-blur-sm">
      <div className="w-[500px] bg-[#121A2F] border-2 border-purple-500/50 rounded-xl p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-2">
          <h2 className="text-xl font-bold text-purple-400">방어 기술 연구</h2>
          <span className="text-slate-300 font-mono bg-slate-800 px-3 py-1 rounded">보유 포인트: <span className="text-purple-400">{currentPlayerTech} Pts</span></span>
        </div>

        <div className="flex gap-4">
          <div className="flex-1 bg-[#1A233A] p-4 rounded-lg border border-slate-600">
            <h3 className="text-white font-bold mb-3 border-b border-slate-600 pb-1 flex justify-between">
              지진 대응 <span className="text-purple-400">Lv.{eqLevel}</span>
            </h3>
            {techData.earthquake.map(t => {
              const isUnlocked = eqLevel >= t.level;
              const canUnlock = eqLevel === t.level - 1 && currentPlayerTech >= t.cost;
              return (
                <div key={t.name} className={`mb-3 p-2 rounded ${isUnlocked ? 'bg-purple-900/30 border border-purple-500' : 'bg-[#121A2F]'}`}>
                  <p className={`text-sm font-bold ${isUnlocked ? 'text-purple-300' : 'text-slate-200'}`}>{t.level}. {t.name}</p>
                  <p className="text-[10px] text-slate-400 mb-1">{t.desc}</p>
                  {!isUnlocked && (
                    <button 
                      onClick={() => onUpgrade('earthquake', t.level, t.cost)}
                      disabled={!canUnlock}
                      className={`text-xs px-3 py-1 rounded w-full mt-1 ${canUnlock ? 'bg-purple-600 hover:bg-purple-500 text-white' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}`}
                    >
                      {canUnlock ? `${t.cost} Pts 해금하기` : (eqLevel < t.level - 1 ? '이전 단계 필요' : '포인트 부족')}
                    </button>
                  )}
                  {isUnlocked && <span className="text-xs text-purple-400 font-bold block mt-1">✔ 연구 완료</span>}
                </div>
              );
            })}
          </div>

          <div className="flex-1 bg-[#1A233A] p-4 rounded-lg border border-slate-600">
            <h3 className="text-white font-bold mb-3 border-b border-slate-600 pb-1 flex justify-between">
              화산 대응 <span className="text-purple-400">Lv.{volLevel}</span>
            </h3>
            {techData.volcano.map(t => {
              const isUnlocked = volLevel >= t.level;
              const canUnlock = volLevel === t.level - 1 && currentPlayerTech >= t.cost;
              return (
                <div key={t.name} className={`mb-3 p-2 rounded ${isUnlocked ? 'bg-purple-900/30 border border-purple-500' : 'bg-[#121A2F]'}`}>
                  <p className={`text-sm font-bold ${isUnlocked ? 'text-purple-300' : 'text-slate-200'}`}>{t.level}. {t.name}</p>
                  <p className="text-[10px] text-slate-400 mb-1">{t.desc}</p>
                  {!isUnlocked && (
                    <button 
                      onClick={() => onUpgrade('volcano', t.level, t.cost)}
                      disabled={!canUnlock}
                      className={`text-xs px-3 py-1 rounded w-full mt-1 ${canUnlock ? 'bg-purple-600 hover:bg-purple-500 text-white' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}`}
                    >
                      {canUnlock ? `${t.cost} Pts 해금하기` : (volLevel < t.level - 1 ? '이전 단계 필요' : '포인트 부족')}
                    </button>
                  )}
                  {isUnlocked && <span className="text-xs text-purple-400 font-bold block mt-1">✔ 연구 완료</span>}
                </div>
              );
            })}
          </div>
        </div>
        
        <button onClick={onClose} className="w-full mt-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded font-bold">닫기</button>
      </div>
    </div>
  );
}