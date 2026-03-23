//활성화 에너지, 전체 UI

"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import ActivationEnergyGraph from "./ActivationEnergyGraph";
import LabTable from "./LabTable";
import InstructionModal from "./InstructionModal";
import { Substrate, EnzymeType} from "./types";

const EnzymeSimulation = () => {
  const [energyLevel, setEnergyLevel] = useState(0);
  const [focusedSubstrateId, setFocusedSubstrateId] = useState<string | null>(null);
  const [activeSubstrate, setActiveSubstrate] = useState<Substrate | null>(null);
  const [isReacted, setIsReacted] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [showInstructions, setShowInstructions] = useState(true);

  const lastBoundSubstrateId = useRef<string | null>(null);
  const lastSubstrateId = useRef<string | null>(null);
  const lastIsBound = useRef<boolean>(false);
  const animationTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastStateKey = useRef<string>("");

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
    if (messageTimerRef.current) {
      clearTimeout(messageTimerRef.current);
    }

    setStatusMessage({ text, type });

    messageTimerRef.current = setTimeout(() => {
      setStatusMessage({ text: "", type: null });
      messageTimerRef.current = null; // 타이머 종료 후 초기화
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

    lastStateKey.current = ""; 
    lastSubstrateId.current = null;
    lastIsBound.current = false;
    setVisualIsBound(false);
  };

  useEffect(() => {
    if (activeSubstrate) {
      // 1. 우선 그래프의 타입과 기본 Ea를 현재 기질에 맞게 즉시 변경
      setGraphState({
        type: activeSubstrate.type,
        baseEa: activeSubstrate.baseEa,
        reduction: activeSubstrate.boundEnzyme?.reduction || 0.38
      });

      const currentBoundId = activeSubstrate.boundEnzyme ? activeSubstrate.id : null;

      // 2. 만약 효소가 결합되어 있는 상태라면
      if (activeSubstrate.boundEnzyme) {
        if (lastBoundSubstrateId.current !== currentBoundId) {
          setVisualIsBound(false); // 일단 높은 산으로 리셋
          const timer = setTimeout(() => {
            setVisualIsBound(true);
          }, 300);
          lastBoundSubstrateId.current = currentBoundId; // 현재 상태 기억
          return () => clearTimeout(timer);
        }
      } else {
        // 효소가 없다면 당연히 높은 산 유지
        setVisualIsBound(false);
        lastBoundSubstrateId.current = null;
      }
    }
    // activeSubstrate가 null이 되어도 graphState는 유지되므로 상태 유지는 계속 작동합니다.
  }, [activeSubstrate, activeSubstrate?.boundEnzyme]);

  useEffect(() => {
    return () => {
      if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (activeSubstrate?.boundEnzyme) {
      showMessage("✨ 활성화 에너지 감소: 효소의 도움으로 반응에 필요한 에너지가 줄어들었습니다.", "success");
    }
  }, [activeSubstrate?.boundEnzyme]);

  //활성화에너지 양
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
      // ✅ 해결: 함수형 업데이트(prev => ...) 내부에서 새로운 값을 계산하고 조건을 체크합니다.
      setClickCount(prev => {
        const newCount = prev + 1;
        if (newCount >= 10) {
          showMessage("💡 활성화 에너지 장벽: 효소 없이 반응이 일어나려면 매우 큰 에너지가 필요합니다. 효소를 결합해 보세요!", "info");
          return 0; // 메시지 출력 후 카운트 초기화
        }
        return newCount;
      });
    } else {
      setClickCount(0);
    }

    //활성화 에너지 클릭 효율성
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

  //전체 화면 UI
  return (
    <div className="flex flex-col xl:flex-row min-h-screen bg-slate-100 p-6 pt-12 gap-6 font-sans select-none">
      
      <InstructionModal isOpen={showInstructions} onClose={() => setShowInstructions(false)} />

      {/* 왼쪽 패널: 실험 조작 영역 */}
      <div className="w-full xl:w-1/2 bg-white rounded-3xl p-8 shadow-xl border-2 border-slate-200 flex flex-col min-h-[600px]">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-black text-slate-800 mb-1 flex items-center gap-2">효소 작용의 원리 알아보기</h2>
            <p className="text-slate-500 font-medium text-sm">반응물을 클릭하여 반응을 시도해 봅시다.</p>
          </div>
          <button 
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold text-xs shadow-sm hover:bg-slate-200 hover:text-red-600 transition-all active:scale-95"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            반응 초기화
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
                setClickCount(0);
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
      </div>

      {/* 오른쪽 패널: 데이터 및 그래프 분석 */}
      <div className="w-full xl:w-1/2 bg-slate-800 rounded-3xl p-8 shadow-2xl border-4 border-slate-700 flex flex-col items-center relative overflow-hidden min-h-[650px]">
        
        <div className="w-full text-center z-20 mb-4">
          <div className="absolute top-6 right-6">
            <button 
              onClick={() => setShowInstructions(true)}
              className="p-2 bg-slate-700 text-slate-400 rounded-full hover:bg-slate-600 transition-all border border-slate-600"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </button>
          </div>

          <div className="text-center">
            <h3 className="text-2xl font-bold text-white mb-2">활성화에너지 분석 그래프</h3>
            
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
        </div>

        <div className="w-full flex-1 bg-slate-100 rounded-[40px] p-6 border-4 border-slate-700 relative overflow-hidden mb-8 shadow-inner">
          <ActivationEnergyGraph 
            // 1. 현재 반응물의 타입을 넘겨주어 그래프 모양을 결정합니다.
            type={graphState.type} 
            baseEa={graphState.baseEa}
            energyLevel={energyLevel} 
            isBound={visualIsBound} // 실제 결합 여부가 아닌 애니메이션용 상태 전달
            reduction={graphState.reduction} 
            isReacted={isReacted}
          />
        </div>

        <div className="w-full mt-auto">
          <div className="flex justify-between items-end px-2 mb-3 text-slate-400">
              <span className="text-[11px] font-black uppercase tracking-widest">반응 활성</span>
              <span className="text-emerald-400 font-mono font-bold text-2xl">{Math.floor(energyLevel)}%</span>
          </div>

          <div className="h-8 bg-white rounded-2xl overflow-hidden border-2 border-slate-700 p-1 shadow-inner">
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