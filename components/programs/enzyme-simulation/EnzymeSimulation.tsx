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

  const [statusMessage, setStatusMessage] = useState<{text: string, type: 'info' | 'warn' | 'success' | null}>({
    text: "",
    type: null
  });

  const showMessage = (text: string, type: 'info' | 'warn' | 'success') => {
    setStatusMessage({ text, type });
    const timer = setTimeout(() => setStatusMessage({ text: "", type: null }), 3000);
    return () => clearTimeout(timer);
  };

  const handleReset = () => {
    setEnergyLevel(0);
    setFocusedSubstrateId(null);
    setActiveSubstrate(null);
    setIsReacted(false);
    setResetKey(prev => prev + 1);
    setStatusMessage({ text: "", type: null });
  };

  useEffect(() => {
    if (activeSubstrate?.boundEnzyme) {
      showMessage("✨ 활성화 에너지 감소: 효소의 도움으로 반응에 필요한 에너지가 줄어들었습니다.", "success");
    }
  }, [activeSubstrate?.boundEnzyme]);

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

    if (!activeSubstrate?.boundEnzyme) {
      showMessage("💡 효소 결합 필요: 효소를 드래그하여 결합시키면 반응이 훨씬 쉬워집니다!", "info");
    }

    setEnergyLevel(prev => {
      const isBound = !!activeSubstrate?.boundEnzyme;
      const efficiency = isBound ? 22 : Math.max(0.4, 5.5 / (1 + Math.pow(prev / 45, 2)));
      return Math.min(100, prev + efficiency);
    });
  }, [isReacted, focusedSubstrateId, activeSubstrate]);

  useEffect(() => {
    if (energyLevel >= 99.6 && !isReacted) {
      setIsReacted(true);
      showMessage("🎉 반응 성공: 반응물이 생성물로 성공적으로 분해되었습니다!", "success");
    }
  }, [energyLevel, isReacted]);

  return (
    // ✅ 동료의 UI 기준: bg-slate-100 및 패딩 적용
    <div className="flex flex-col xl:flex-row min-h-screen bg-slate-100 p-6 pt-12 gap-6 font-sans select-none">
      
      <InstructionModal 
        isOpen={showInstructions} 
        onClose={() => setShowInstructions(false)} 
      />

      {/* === 🔍 왼쪽 패널: 실험 조작 영역 === */}
      <div className="w-full xl:w-1/2 bg-white rounded-3xl p-8 shadow-xl border-2 border-slate-200 flex flex-col min-h-[600px]">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-black text-slate-800 mb-1 flex items-center gap-2">🔍 효소-기질 복합체 형성 실험</h2>
            <p className="text-slate-500 font-medium text-sm">반응물을 클릭하여 에너지를 채우고 효소를 결합시켜보세요.</p>
          </div>
          <button 
            onClick={() => setShowInstructions(true)}
            className="p-2 bg-slate-100 text-slate-400 rounded-full hover:bg-slate-200 transition-all"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </button>
        </div>

        {/* 메인 실험 테이블 공간 */}
        <div className="flex-1 bg-slate-50 rounded-2xl border-4 border-slate-200 overflow-hidden relative shadow-inner">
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
            onSpecificityError={() => showMessage("❌ 기질 특이성 불일치: 이 효소는 해당 반응물과 결합할 수 없습니다.", "warn")}
          />
        </div>

        {/* 하단 초기화 버튼 */}
        <div className="mt-6">
          <button 
            onClick={handleReset}
            className="w-full py-4 bg-slate-700 text-white rounded-2xl font-black text-lg hover:bg-slate-800 transition-all transform active:scale-95 flex items-center justify-center gap-2 shadow-md"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            실험 초기화
          </button>
        </div>
      </div>

      {/* === 🔬 오른쪽 패널: 데이터 및 그래프 분석 === */}
      <div className="w-full xl:w-1/2 bg-slate-800 rounded-3xl p-8 shadow-xl border-4 border-slate-700 flex flex-col items-center relative overflow-hidden min-h-[600px]">
        
        <div className="w-full text-center z-20 mb-4">
          <h3 className="text-2xl font-bold text-white mb-2">🔬 활성화 에너지 분석 뷰</h3>
          
          <div className="h-12 flex items-center justify-center">
            {statusMessage.text && (
              <div className={`px-5 py-2 rounded-full text-sm font-bold shadow-lg animate-bounce transition-all
                ${statusMessage.type === 'success' ? 'bg-emerald-100 text-emerald-800' : 
                  statusMessage.type === 'warn' ? 'bg-red-100 text-red-800' : 
                  'bg-blue-100 text-blue-800'}`}>
                {statusMessage.text}
              </div>
            )}
          </div>
        </div>

        <div className="w-full flex-1 bg-white/5 backdrop-blur-sm rounded-[40px] p-6 border border-white/10 relative overflow-hidden mb-8">
          <ActivationEnergyGraph 
            energyLevel={energyLevel} 
            isBound={!!activeSubstrate?.boundEnzyme} 
            reduction={0.38} 
            isReacted={isReacted} 
          />
        </div>

        <div className="w-full mt-auto">
          <div className="flex justify-between items-end px-2 mb-3 text-slate-400">
              <span className="text-[11px] font-black uppercase tracking-widest">Reaction Progress</span>
              <span className="text-emerald-400 font-mono font-bold text-2xl">{Math.floor(energyLevel)}%</span>
          </div>
          <div className="h-8 bg-slate-900 rounded-2xl overflow-hidden border-2 border-slate-700 p-1">
            <div 
              className={`h-full rounded-xl transition-all duration-150 ${activeSubstrate?.boundEnzyme ? 'bg-emerald-500 shadow-[0_0_20px_#10b981]' : 'bg-orange-500'}`} 
              style={{ width: `${energyLevel}%` }} 
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnzymeSimulation;