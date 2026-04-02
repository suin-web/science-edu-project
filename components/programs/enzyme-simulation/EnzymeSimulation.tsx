"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from 'react-dom';
import ActivationEnergyGraph from "./ActivationEnergyGraph";
import LabTable from "./LabTable";
import InstructionModal from "./InstructionModal";
import { Substrate, EnzymeType } from "./types";

const EnzymeSimulation = () => {
  const [energyLevel, setEnergyLevel] = useState(0);
  const [focusedSubstrateId, setFocusedSubstrateId] = useState<string | null>(null);
  const [activeSubstrate, setActiveSubstrate] = useState<Substrate | null>(null);
  const [isReacted, setIsReacted] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [showInstructions, setShowInstructions] = useState(true);
  const [scale, setScale] = useState(1);
  // ✅ 모바일 여부를 상태로 관리 (768px 미만)
  const [isMobile, setIsMobile] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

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

  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'info' | 'warn' | 'success' | null }>({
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
    lastStateKey.current = "";
    lastSubstrateId.current = null;
    lastIsBound.current = false;
    setVisualIsBound(false);
  };

  useEffect(() => { setIsMounted(true); }, []);

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      // ✅ 768px 미만은 모바일 레이아웃 (scale 미사용)
      const mobile = w < 768;
      setIsMobile(mobile);

      if (!mobile) {
        // PC / 태블릿: 기존 scale 로직 그대로 유지
        const windowHeight = window.innerHeight - 80;
        const baseWidth = 1400;
        const baseHeight = 850;
        const widthRatio = (w * 0.95) / baseWidth;
        const heightRatio = (windowHeight * 0.95) / baseHeight;
        setScale(Math.min(widthRatio, heightRatio));
      } else {
        setScale(1);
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
    return () => { if (messageTimerRef.current) clearTimeout(messageTimerRef.current); };
  }, []);

  useEffect(() => {
    if (activeSubstrate?.boundEnzyme) {
      showMessage("✨ 활성화 에너지 감소: 효소의 도움으로 반응에 필요한 에너지가 줄어들었습니다.", "success");
    }
  }, [activeSubstrate?.boundEnzyme]);

  useEffect(() => {
    if (energyLevel > 0 && !isReacted) {
      const timer = setInterval(() => {
        const isBound = !!activeSubstrate?.boundEnzyme;
        
        // 💡 [매우 어려움] 
        // 게이지가 찰수록(energyLevel이 높아질수록) 떨어지는 속도가 제곱으로 빨라집니다.
        // 80~90% 구간에서 엄청나게 빠른 속도로 에너지가 식어버립니다.
        const decayBase = isBound ? 0.32 : 0.25; 
        const fatigue = isBound ? 0 : Math.pow(energyLevel / 100, 2) * 0.6; 
        
        setEnergyLevel(prev => {
          const nextLevel = Math.max(0, prev - (decayBase + fatigue));
          return nextLevel;
        });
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
        // 난이도가 올라간 만큼 알림이 뜨는 클릭 횟수(타이밍)도 늦췄습니다.
        if (newCount === 10) {
          showMessage("💡 효소 없이 반응하려면 매우 큰 에너지가 필요합니다.\n 효소를 결합하거나 포기하지 말고 계속 탭해보세요!", "info");
        } else if (newCount === 50) {
          showMessage("🔥 에너지가 쌓이고 있습니다! 장벽을 넘기 위해 더 열심히 클릭하세요!", "warn");
        } else if (newCount === 90) {
          showMessage("🚀 활성화 에너지 장벽의 끝이 보입니다! 손가락이 안 보일 정도로 빠르게!!", "warn");
        }
        return newCount;
      });
    } else {
      setClickCount(0); 
    }

    setEnergyLevel(prev => {
      const isBound = !!activeSubstrate?.boundEnzyme;
      // 💡 [매우 어려움] 1클릭당 오르는 에너지를 2.5에서 1.8로 대폭 낮췄습니다.
      // 순수하게 약 80~100번 가까이 엄청난 속도로 연타해야 합니다.
      const efficiency = isBound ? 22 : 1.8; 
      return Math.min(100, prev + efficiency);
    });
  }, [isReacted, focusedSubstrateId, activeSubstrate]);

  useEffect(() => {
    if (energyLevel >= 99.6 && !isReacted) {
      setIsReacted(true);
      setEnergyLevel(100); // 💡 추가됨: 성공 판정이 나면 UI 게이지를 깔끔하게 100%로 채움

      if (activeSubstrate?.boundEnzyme) {
        showMessage("🎉 반응 성공: 효소의 도움으로 반응물이 쉽게 분해되었습니다!", "success");
      } else {
        showMessage("🔥 시간이 오래걸렸지만, 효소 없이 반응에 성공했습니다!", "success");
      }
    }
  }, [energyLevel, isReacted, activeSubstrate]);

  // ─────────────────────────────────────────────────────────────
  // 공통 LabTable props (모바일/PC 공유)
  // ─────────────────────────────────────────────────────────────
  const labTableProps = {
    // ✅ 모바일은 scale=1 전달 (scale 변환 없으므로 좌표 보정 불필요)
    scale: isMobile ? 1 : scale,
    isMobile,
    onShowGlobalMessage: showMessage,
    focusedSubstrateId,
    setFocusedSubstrateId: (id: string | null) => {
      if (id !== focusedSubstrateId && id !== null) {
        setIsReacted(false);
        setEnergyLevel(0);
        setClickCount(0);
      }
      setFocusedSubstrateId(id);
    },
    onSubstrateClick: handleSubstrateClick,
    activeSubstrate,
    setActiveSubstrate,
    isReacted,
  };

  // ─────────────────────────────────────────────────────────────
  // ✅ 모바일 전용 레이아웃
  //    - scale 변환 없이 뷰포트 크기에 자연스럽게 맞춤
  //    - 그래프(위 45%) + 실험실(아래 55%) 세로 배치
  //    - 스크롤 없이 한 화면에 모두 표시
  // ─────────────────────────────────────────────────────────────
  if (isMobile && isMounted) {
    return (
      <div
        className="fixed left-0 w-full bottom-0 flex flex-col bg-slate-100"
        style={{ top: '80px' }}
      >
        {showInstructions && createPortal(
          <InstructionModal isOpen={true} onClose={() => setShowInstructions(false)} />,
          document.body
        )}

        {/* ── 상단: 그래프 패널 (45vh) ── */}
        <div
          className="flex flex-col bg-slate-800 px-3 pt-3 pb-2 shrink-0"
          style={{ height: '45%' }}
        >
          {/* 헤더 */}
          <div className="flex items-center justify-between mb-1 shrink-0">
            <h3 className="text-xs font-bold text-white">활성화에너지 분석 그래프</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={handleReset}
                className="flex items-center gap-1 px-2 py-1 bg-slate-700 text-slate-300 rounded-lg font-bold text-[10px] border border-slate-600 active:scale-95 transition-transform"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>
                </svg>
                초기화
              </button>
              <button
                onClick={() => setShowInstructions(true)}
                className="p-1.5 bg-slate-700 text-slate-400 rounded-full border border-slate-600"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
              </button>
            </div>
          </div>

          {/* 상태 메시지 */}
          <div className="h-5 flex items-center justify-center shrink-0 overflow-hidden">
            {statusMessage.text && (
              <div className={`px-3 py-0.5 rounded-full text-[10px] font-bold truncate max-w-full ${
                statusMessage.type === 'success' ? 'bg-emerald-100 text-emerald-800' :
                statusMessage.type === 'warn' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
              }`}>
                {/* 줄바꿈 있는 메시지는 첫 줄만 표시 */}
                {statusMessage.text.split('\n')[0]}
              </div>
            )}
          </div>

          {/* 그래프 SVG */}
          <div className="flex-1 bg-slate-100 rounded-2xl p-1.5 border-2 border-slate-600 overflow-hidden shadow-inner min-h-0">
            <ActivationEnergyGraph
              type={graphState.type}
              baseEa={graphState.baseEa}
              energyLevel={energyLevel}
              isBound={visualIsBound}
              reduction={graphState.reduction}
              isReacted={isReacted}
            />
          </div>

          {/* 게이지 바 */}
          <div className="shrink-0 mt-1.5">
            <div className="flex justify-between items-center px-1 mb-1">
              <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">반응 활성</span>
              <span className="text-emerald-400 font-mono font-bold text-xs">{Math.floor(energyLevel)}%</span>
            </div>
            <div className="h-3 bg-white rounded-full overflow-hidden border border-slate-600 p-[2px] shadow-inner">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  activeSubstrate?.boundEnzyme ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-orange-500'
                }`}
                style={{ width: `${energyLevel}%` }}
              />
            </div>
          </div>
        </div>

        {/* ── 하단: 실험실 패널 (55vh) ── */}
        <div
          className="flex flex-col bg-white px-3 pt-2 pb-2"
          style={{ height: '55%' }}
        >
          <div className="shrink-0 mb-1">
            <h2 className="text-xs font-black text-slate-800">효소 작용의 원리 알아보기</h2>
            <p className="text-slate-400 text-[10px]">반응물을 연속으로 클릭하여 반응을 시도해보세요.</p>
          </div>
          <div className="flex-1 bg-slate-50 rounded-xl border-2 border-slate-200 overflow-hidden relative shadow-inner min-h-0">
            <LabTable key={resetKey} {...labTableProps} />
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // PC / 태블릿 레이아웃 (기존 scale 방식 완전 유지)
  // ─────────────────────────────────────────────────────────────
  return (
    <div
      className="fixed left-0 w-full bottom-0 overflow-hidden bg-slate-100"
      style={{ top: '80px' }}
    >
      <div
        className="absolute top-1/2 left-1/2"
        style={{
          width: '1400px',
          height: '850px',
          marginLeft: '-700px',
          marginTop: '-430px',
          transform: `scale(${scale})`,
          transformOrigin: 'center center'
        }}
      >
        <div className="flex flex-row h-full p-6 font-sans select-none gap-6 relative">

          {showInstructions && isMounted && createPortal(
            <InstructionModal isOpen={true} onClose={() => setShowInstructions(false)} />,
            document.body
          )}

          {/* === 왼쪽 패널 === */}
          <div className="w-1/2 bg-white rounded-3xl p-8 shadow-xl border-2 border-slate-200 flex flex-col h-full relative z-10">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-black text-slate-800 mb-1 flex items-center gap-2">효소 작용의 원리 알아보기</h2>
                <p className="text-slate-500 font-medium text-sm">반응물을 연속으로 클릭하여 반응을 시도해보세요.</p>
              </div>
              <button
                onClick={handleReset}
                className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold text-xs shadow-sm hover:bg-slate-200 hover:text-red-600 transition-all active:scale-95"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                반응 초기화
              </button>
            </div>

            <div className="flex-1 bg-slate-50 rounded-2xl border-4 border-slate-200 overflow-hidden relative shadow-inner">
              <LabTable key={resetKey} {...labTableProps} />
            </div>
          </div>

          {/* === 오른쪽 패널 === */}
          <div className="w-1/2 bg-slate-800 rounded-3xl p-8 shadow-2xl border-4 border-slate-700 flex flex-col items-center relative overflow-hidden h-full z-10">
            <div className="w-full text-center z-20 mb-4">
              <div className="absolute top-6 right-6">
                <button onClick={() => setShowInstructions(true)} className="p-2 bg-slate-700 text-slate-400 rounded-full hover:bg-slate-600 transition-all border border-slate-600">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                </button>
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">활성화에너지 분석 그래프</h3>
              <div className="h-12 flex items-center justify-center">
                {statusMessage.text && (
                  <div className={`px-5 py-2 rounded-full text-center whitespace-pre-wrap text-sm font-bold shadow-lg animate-bounce transition-all ${statusMessage.type === 'success' ? 'bg-emerald-100 text-emerald-800' : statusMessage.type === 'warn' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}`}>
                    {statusMessage.text}
                  </div>
                )}
              </div>
            </div>

            <div className="w-full flex-1 bg-slate-100 rounded-[40px] p-6 border-4 border-slate-700 relative overflow-hidden mb-8 shadow-inner">
              <ActivationEnergyGraph
                type={graphState.type} baseEa={graphState.baseEa} energyLevel={energyLevel}
                isBound={visualIsBound} reduction={graphState.reduction} isReacted={isReacted}
              />
            </div>

            <div className="w-full mt-auto">
              <div className="flex justify-between items-end px-2 mb-3 text-slate-400">
                <span className="text-[11px] font-black uppercase tracking-widest">반응 활성</span>
                <span className="text-emerald-400 font-mono font-bold text-2xl">{Math.floor(energyLevel)}%</span>
              </div>
              <div className="h-8 bg-white rounded-2xl overflow-hidden border-2 border-slate-700 p-1 shadow-inner">
                <div className={`h-full rounded-xl transition-all duration-150 ${activeSubstrate?.boundEnzyme ? 'bg-emerald-500 shadow-[0_0_20px_#10b981]' : 'bg-orange-500'}`} style={{ width: `${energyLevel}%` }} />
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default EnzymeSimulation;
