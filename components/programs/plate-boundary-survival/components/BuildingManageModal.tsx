'use client';

import React from 'react';

interface BuildingManageModalProps {
  isOpen: boolean;
  cellIndex: number | null;
  buildingName: string;
  isShielded: boolean;
  refundAmount: number;
  onClose: () => void;
  onDemolish: () => void;
  onRetrofit: () => void;
}

export default function BuildingManageModal({ isOpen, cellIndex, buildingName, isShielded, refundAmount, onClose, onDemolish, onRetrofit }: BuildingManageModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] backdrop-blur-sm">
      <div className="w-80 bg-[#121A2F] border-2 border-slate-500 rounded-xl p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-2">
          <h2 className="text-xl font-bold text-white">건물 관리</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white font-bold text-xl px-2">✕</button>
        </div>
        
        <div className="text-center mb-6 mt-2">
           <h3 className="text-2xl font-bold text-cyan-400 mb-1">{buildingName}</h3>
           {/* 💡 방어막 표시를 파란색으로 명확하게 수정 */}
           {isShielded && <span className="text-xs font-bold text-blue-300 bg-blue-900/50 border border-blue-500 px-2 py-1 rounded mt-2 inline-block shadow-[0_0_10px_rgba(59,130,246,0.5)]">🛡️ 1회용 티타늄 방어막 가동중</span>}
        </div>

        <div className="flex flex-col gap-3">
          <button onClick={onRetrofit} disabled={isShielded} className={`w-full py-3 font-bold rounded-lg border transition-all ${isShielded ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed' : 'bg-blue-900/50 text-blue-300 border-blue-600 hover:bg-blue-800'}`}>
            {isShielded ? '방어막 가동중' : '내진 보강 공사 (100 G)'}
          </button>
          <button onClick={onDemolish} className="w-full py-3 bg-red-950/50 text-red-400 border border-red-800 hover:bg-red-900 font-bold rounded-lg transition-all">
            건물 철거 (+{refundAmount} G 환급)
          </button>
        </div>
      </div>
    </div>
  );
}