'use client';

import React from 'react';

interface BuildMenuModalProps {
  isOpen: boolean;
  cellIndex: number | null;
  rebuildMode?: boolean; // 💡 용도 변경 특례법 모드
  oldBuildingCost?: number; // 💡 기존 건물 가격
  onClose: () => void;
  onBuild: (buildingName: string, finalCost: number) => void;
}

// 💡 건물 데이터 외부에서 쓸 수 있게 export
export const BUILDING_DATA = [
  { name: '주거 단지', cost: 150, effect: '인구 +50' },
  { name: '연구소', cost: 200, effect: '자금 -10, 연구 +10' },
  { name: '지열 발전소', cost: 1500, effect: '자금 +500 (화산 지대 전용)' },
];

export default function BuildMenuModal({ isOpen, cellIndex, rebuildMode = false, oldBuildingCost = 0, onClose, onBuild }: BuildMenuModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] backdrop-blur-sm">
      <div className="w-96 bg-[#121A2F] border-2 border-cyan-500/50 rounded-xl p-6 shadow-[0_0_30px_rgba(0,0,0,0.8)]">
        <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-2">
          <h2 className={`text-xl font-bold ${rebuildMode ? 'text-yellow-400' : 'text-cyan-400'}`}>
            {rebuildMode ? '용도 변경 특례법' : '신규 건설'} (타일 {cellIndex}번)
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white font-bold text-xl px-2">✕</button>
        </div>
        
        {rebuildMode && <p className="text-xs text-yellow-300 mb-4">기존 건물({oldBuildingCost}G)과의 차액만 지불합니다.</p>}

        <div className="flex flex-col gap-3">
          {BUILDING_DATA.map((b) => {
            // 💡 용도 변경 시 최종 지불 가격 계산
            const finalCost = rebuildMode ? Math.max(0, b.cost - oldBuildingCost) : b.cost;
            
            return (
              <button 
                key={b.name}
                onClick={() => onBuild(b.name, finalCost)}
                className={`w-full flex justify-between items-center p-4 bg-[#1A233A] rounded-lg border ${rebuildMode ? 'border-yellow-600/50 hover:border-yellow-400' : 'border-slate-600 hover:border-cyan-400'} transition-all text-left`}
              >
                <div>
                  <h3 className="font-bold text-white text-lg">{b.name}</h3>
                  <p className="text-xs text-slate-400 mt-1">{b.effect}</p>
                </div>
                <span className={`px-3 py-1 font-bold rounded-md border ${rebuildMode ? 'bg-yellow-900/50 text-yellow-300 border-yellow-700' : 'bg-cyan-900/50 text-cyan-300 border-cyan-700'}`}>
                  {finalCost === 0 && rebuildMode ? '무료' : `${finalCost} G`}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  );
}