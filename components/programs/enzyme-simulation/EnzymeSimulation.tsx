"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from 'react-dom';
import ActivationEnergyGraph from "./ActivationEnergyGraph";
import LabTable from "./LabTable";
import InstructionModal from "./InstructionModal";
import { Substrate, EnzymeType} from "./types";
import { motion } from "framer-motion";

const EnzymeSimulation = () => {
  const [energyLevel, setEnergyLevel] = useState(0);
  const [focusedSubstrateId, setFocusedSubstrateId] = useState<string | null>(null);
  const [activeSubstrate, setActiveSubstrate] = useState<Substrate | null>(null);
  const [isReacted, setIsReacted] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [showInstructions, setShowInstructions] = useState(true);
  
  // ✅ 스케일 및 모바일 판별 상태 추가
  const [scale, setScale] = useState(1);
  const [isMobile, setIsMobile] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  const lastBoundSubstrateId = useRef<string | null>(null);
  const animationTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [graphState, setGraphState] = useState({
    type: '1' as EnzymeType,
    baseEa: 120,
    reduction: 0.38
  });
  const [visualIsBound, setVisualIsBound] = useState(false);

  const [statusMessage, setStatusMessage] = useState<{text: string, type: 'info' | 'warn' | 'success' | null}>({
    text: "",
    type: null
  });

  const [clickCount, setClickCount] = useState(0);
  const messageTimerRef = useRef<NodeJS.Timeout | null>(null);

  const showMessage = (text: string, type: 'info' | 'warn' | 'success') => {
    if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
    setStatusMessage({ text, type });
    messageTimerRef.current = setTimeout(() => {
      setStatusMessage({ text: "", type: null });
      messageTimerRef.current = null;
    }, 3000);
  };

  const handleReset = () => {
    setEnergyLevel(0);
    setFocusedSubstrateId(null);
    setActiveSubstrate(null);
    setIsReacted(false);
    setClickCount(0);
    setResetKey(prev => prev + 1);
    setStatusMessage({ text: "", type: null });
    lastBoundSubstrateId.current = null;
    setVisualIsBound(false);
  };

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // ✅ 핵심: 화면 크기에 따라 PC(Scale)와 모바일(Stack) 모드를 전환합니다.
  useEffect(() => {
    const handleResize = () => {
      const windowWidth = window.innerWidth;
      const windowHeight = window.innerHeight - 80; 

      if (windowWidth < 1024) {
        setIsMobile(true);
        setScale(1);
      } else {
        setIsMobile(false);
        const widthRatio = (windowWidth * 0.95) / 1400;
        const heightRatio = (windowHeight * 0.95) / 850;
        setScale(Math.min(widthRatio, heightRatio));
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize(); 
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (activeSubstrate) {
      setGraphState({
        type: activeSubstrate.type,
        baseEa: activeSubstrate.baseEa,
        reduction: activeSubstrate.boundEnzyme?.reduction || 0.38
      });
      const currentBoundId = activeSubstrate.boundEnzyme ? activeSubstrate.id : null;
      if (activeSubstrate.boundEnzyme) {
        if (lastBoundSubstrateId.current !== currentBoundId) {
          setVisualIsBound(false);
          const timer = setTimeout(() => { setVisualIsBound(true); }, 300);
          lastBoundSubstrateId.current = currentBoundId; 
          return () => clearTimeout(timer);
        }
      } else {
        setVisualIsBound(false);
        lastBoundSubstrateId.current = null;
      }
    }
  }, [activeSubstrate, activeSubstrate?.boundEnzyme]);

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
    const isBound = !!activeSubstrate?.boundEnzyme;

    if (!isBound) {
      setClickCount(prev => {
        const newCount = prev + 1;
        if (newCount >= 10) {
          showMessage("💡 활성화 에너지 장벽: 효소 없이 반응이 일어나려면 매우 큰 에너지가 필요합니다.", "info");
          return 0; 
        }
        return newCount;
      });
    } else {
      setClickCount(0);
    }

    setEnergyLevel(prev => {
      const efficiency = isBound ? 22 : Math.max(0.4, 5.5 / (1 + Math.pow(prev / 45, 2)));
      return Math.min(100, prev + efficiency);
    });
  }, [isReacted, focusedSubstrateId, activeSubstrate]);

  useEffect(() => {
    if (energyLevel >= 99.6 && !isReacted) {
      setIsReacted(true);
      showMessage("🎉 반응 성공: 분해되었습니다!", "success");
    }
  }, [energyLevel, isReacted]);

  return (
    // 모바일이면 위아래 스크롤 허용, PC면 화면 밖으로 못 나가게 고정(overflow-hidden)
    <div className="fixed left-0 w-full bottom-0 flex items-center justify-center bg-slate-100 overflow-hidden" style={{ top: '80px', touchAction: 'none' }}>
      <motion.div 
        className={`relative shrink-0 ${isMobile ? 'w-full max-w-[800px] mx-auto p-4 flex flex-col gap-6 pb-20' : 'flex flex-row p-6 gap-6 font-sans select-none'}`}
        style={isMobile ? { scale: 1 } : { width: '1400px', height: '850px', scale: scale, transformOrigin: 'center center' }}
      >
        
        {showInstructions && isMounted && createPortal(
          <InstructionModal isOpen={true} onClose={() => setShowInstructions(false)} />,
          document.body
        )}

        {/* === 📈 오른쪽(PC) / 상단(모바일) 패널 : 그래프 === */}
        <div className={`${isMobile ? 'w-full order-1 min-h-[350px]' : 'w-1/2 order-2 h-full'} bg-slate-800 rounded-3xl p-4 lg:p-6 shadow-2xl border-2 border-slate-700 flex flex-col items-center relative z-10`}>
          
          <div className="absolute top-4 right-4 z-30">
            <button onClick={() => setShowInstructions(true)} className="p-1.5 bg-slate-700 text-slate-400 rounded-full hover:bg-slate-600 border border-slate-600">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </button>
          </div>

          {/* ✅ 그래프 UI 다이어트: 텍스트와 메시지 창을 얇게 만들었습니다. */}
          <div className="w-full text-center z-20 mb-2">
            <h3 className="text-lg font-bold text-white mb-1 tracking-tight">활성화에너지 분석</h3>
            <div className="h-6 flex items-center justify-center">
              {statusMessage.text && (
                <div className={`px-3 py-0.5 rounded-full text-center text-xs font-bold shadow-md transition-all ${statusMessage.type === 'success' ? 'bg-emerald-100 text-emerald-800' : statusMessage.type === 'warn' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}`}>
                  {statusMessage.text}
                </div>
              )}
            </div>
          </div>

          {/* ✅ 여백(p)과 테두리(border)를 확 줄여서 그래프 영역 극대화 */}
          <div className="w-full flex-1 bg-slate-100 rounded-2xl p-1 border-2 border-slate-600 relative overflow-hidden mb-3 shadow-inner">
            <ActivationEnergyGraph 
              type={graphState.type} baseEa={graphState.baseEa} energyLevel={energyLevel} 
              isBound={visualIsBound} reduction={graphState.reduction} isReacted={isReacted}
            />
          </div>

          {/* ✅ 진행바 다이어트: 높이를 대폭 낮춤 */}
          <div className="w-full mt-auto">
            <div className="flex justify-between items-end px-1 mb-1 text-slate-400">
                <span className="text-[10px] font-bold uppercase tracking-widest">반응 활성</span>
                <span className="text-emerald-400 font-mono font-bold text-lg leading-none">{Math.floor(energyLevel)}%</span>
            </div>
            <div className="h-3 bg-white rounded-full overflow-hidden border border-slate-600 p-0.5 shadow-inner">
              <div className={`h-full rounded-full transition-all duration-150 ${activeSubstrate?.boundEnzyme ? 'bg-emerald-500' : 'bg-orange-500'}`} style={{ width: `${energyLevel}%` }} />
            </div>
          </div>
        </div>


        {/* === 🧪 왼쪽(PC) / 하단(모바일) 패널 : 실험실 === */}
        <div className={`${isMobile ? 'w-full order-2 min-h-[500px]' : 'w-1/2 order-1 h-full'} bg-white rounded-3xl p-4 lg:p-6 shadow-xl border-2 border-slate-200 flex flex-col relative z-10`}>
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-lg font-black text-slate-800 leading-none mb-1">효소 작용 실험</h2>
              <p className="text-slate-500 font-medium text-[11px]">반응물을 클릭하여 반응을 시도해 봅시다.</p>
            </div>
            <button onClick={handleReset} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg font-bold text-[11px] shadow-sm hover:bg-slate-200 active:scale-95">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
              초기화
            </button>
          </div>

          <div className="flex-1 bg-slate-50 rounded-2xl border-2 border-slate-200 overflow-hidden relative shadow-inner">
            <LabTable 
              key={resetKey}
              scale={scale} // PC에서는 축소 비율, 모바일에서는 1이 전달됨
              isMobile={isMobile}
              focusedSubstrateId={focusedSubstrateId}
              setFocusedSubstrateId={(id: string | null) => {
                if (id !== focusedSubstrateId && id !== null) { setIsReacted(false); setEnergyLevel(0); setClickCount(0); }
                setFocusedSubstrateId(id);
              }}
              onSubstrateClick={handleSubstrateClick} activeSubstrate={activeSubstrate} setActiveSubstrate={setActiveSubstrate} isReacted={isReacted}
            />
          </div>
        </div>

      </motion.div>
    </div>
  );
};

export default EnzymeSimulation;