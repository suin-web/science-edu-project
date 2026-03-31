'use client';

import React from 'react';

interface BuildMenuModalProps {
  isOpen: boolean;
  cellIndex: number | null; // 몇 번 타일을 눌렀는지
  onClose: () => void;
  onBuild: (buildingName: string) => void; // 건물 짓기를 선택했을 때 실행할 함수
}

// 임시 건물 목록 (나중에는 gameConfig.json에서 불러올 수 있어)
const mockBuildings = [
  { name: '주거 단지', cost: 150, effect: '인구 +50' },
  { name: '연구소', cost: 200, effect: '자금 -10, 연구 +10' },
  { name: '지열 발전소', cost: 1500, effect: '자금 +500 (화산 지대 전용)' },
];

export default function BuildMenuModal({ isOpen, cellIndex, onClose, onBuild }: BuildMenuModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40">
      <div className="w-96 bg-[#121A2F] border border-cyan-500/50 rounded-xl p-6 shadow-2xl">
        
        <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-2">
          <h2 className="text-xl font-bold text-cyan-400">건설 메뉴 (타일 {cellIndex}번)</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white font-bold">X</button>
        </div>

        <div className="flex flex-col gap-3">
          {mockBuildings.map((b) => (
            <div key={b.name} className="flex justify-between items-center p-3 bg-[#1A233A] rounded border border-slate-600 hover:border-cyan-400 transition-colors">
              <div>
                <h3 className="font-bold text-white">{b.name}</h3>
                <p className="text-xs text-slate-400">{b.effect}</p>
              </div>
              <button 
                onClick={() => onBuild(b.name)}
                className="px-3 py-1 bg-cyan-700 hover:bg-cyan-600 text-white text-sm rounded"
              >
                {b.cost} G
              </button>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}