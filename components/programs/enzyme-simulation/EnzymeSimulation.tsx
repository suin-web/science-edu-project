"use client";

import React, { useState, useEffect, useCallback } from "react";
import ActivationEnergyGraph from "./ActivationEnergyGraph";
import LabTable from "./LabTable";
import InstructionModal from "./InstructionModal";
import { Substrate } from "./types";

const EnzymeSimulation = () => {
  const [energyLevel, setEnergyLevel] = useState(0);
  const [focusedSubstrateId, setFocusedSubstrateId] = useState<string | null>(null);
  const [activeSubstrate, setActiveSubstrate] = useState<Substrate | null>(null);
  const [isReacted, setIsReacted] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [showInstructions, setShowInstructions] = useState(true);

  const handleReset = () => {
    setEnergyLevel(0);
    setFocusedSubstrateId(null);
    setActiveSubstrate(null);
    setIsReacted(false);
    setResetKey(prev => prev + 1);
  };

  // 난이도 시스템: 지수적 에너지 감쇠
  useEffect(() => {
    if (energyLevel > 0 && !isReacted) {
      const timer = setInterval(() => {
        const isBound = !!activeSubstrate?.boundEnzyme;
        const decayBase = isBound ? 0.32 : 1.25;
        const fatigue = isBound ? 0 : Math.pow(energyLevel / 38, 2.5);
        setEnergyLevel(prev => Math.max(0, prev - (decayBase + fatigue)));
      }, 50);
      return () => clearInterval(timer);
    }
  }, [energyLevel, isReacted, activeSubstrate]);

  const handleSubstrateClick = useCallback(() => {
    if (isReacted || !focusedSubstrateId) return;
    setEnergyLevel(prev => {
      const isBound = !!activeSubstrate?.boundEnzyme;
      const efficiency = isBound ? 22 : Math.max(0.4, 5.5 / (1 + Math.pow(prev / 45, 2)));
      return Math.min(100, prev + efficiency);
    });
  }, [isReacted, focusedSubstrateId, activeSubstrate]);

  useEffect(() => {
    if (energyLevel >= 99.6 && !isReacted) setIsReacted(true);
  }, [energyLevel, isReacted]);

  return (
    // ✅ 최상위 컨테이너: pt-14(상단), pb-0(하단) 적용
    <div className="w-full flex flex-col items-center bg-white pt-14 pb-0 px-4 font-sans select-none relative">
      
      {/* 1. 설명창 모달 */}
      <InstructionModal 
        isOpen={showInstructions} 
        onClose={() => setShowInstructions(false)} 
      />

      {/* 2. 상단 바: SCIIT 타이틀 및 버튼 */}
      <div className="w-full max-w-[1600px] flex justify-between items-center mb-4 px-6">
        <div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight">효소 작용 시뮬레이션</h1>
          <p className="text-sm text-slate-400 font-medium">활성화 에너지의 변화에 주목해봅시다</p>
        </div>
        
        <div className="flex gap-3">
          <button 
            onClick={() => setShowInstructions(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-sm shadow-sm hover:bg-slate-50 transition-all active:scale-95"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            도움말
          </button>

          <button 
            onClick={handleReset}
            className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-sm shadow-sm hover:bg-slate-50 hover:text-red-500 transition-all active:scale-95"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            실험 초기화
          </button>
        </div>
      </div>

      {/* 3. 메인 실험 그리드 */}
      <div className="w-full max-w-[1600px] grid grid-cols-12 gap-10 h-[720px] px-4">
        <div className="col-span-6 h-full border border-gray-200 rounded-[40px] bg-white shadow-xl shadow-slate-100/50 overflow-hidden">
          <LabTable 
            key={resetKey}
            focusedSubstrateId={focusedSubstrateId}
            setFocusedSubstrateId={(id: string | null) => {
              if (id !== focusedSubstrateId && id !== null) { 
                setIsReacted(false); 
                setEnergyLevel(0); 
              }
              setFocusedSubstrateId(id);
            }}
            onSubstrateClick={handleSubstrateClick}
            activeSubstrate={activeSubstrate}
            setActiveSubstrate={setActiveSubstrate}
            isReacted={isReacted}
          />
        </div>

        <div className="col-span-6 flex flex-col gap-8 h-full">
           <div className="flex-1 bg-white rounded-[40px] p-8 shadow-xl shadow-slate-100/50 border border-gray-100 relative overflow-hidden">
              <ActivationEnergyGraph 
                energyLevel={energyLevel} 
                isBound={!!activeSubstrate?.boundEnzyme} 
                reduction={0.38} 
                isReacted={isReacted} 
              />
           </div>
           
           <div className="h-32 bg-white p-8 rounded-[32px] border border-gray-100 shadow-xl shadow-slate-100/50 flex flex-col justify-center gap-4">
              <div className="flex justify-between items-end px-2">
                 <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">활성화 에너지</span>
                 <span className="text-blue-500 font-mono font-bold text-xl">{Math.floor(energyLevel)}%</span>
              </div>
              <div className="h-6 bg-gray-50 rounded-full overflow-hidden border border-gray-200 transition-all duration-500 ease-in-out"
                   style={{ width: activeSubstrate?.boundEnzyme ? "65%" : "100%" }}>
                 <div className={`h-full transition-all duration-150 ${activeSubstrate?.boundEnzyme ? 'bg-emerald-500 shadow-[0_0_15px_#10b981]' : 'bg-orange-400'}`} style={{ width: `${energyLevel}%` }} />
              </div>
           </div>
        </div>
      </div>
    </div>
  ); // ✅ 닫는 괄호 추가
}; // ✅ 닫는 중괄호 추가

export default EnzymeSimulation;