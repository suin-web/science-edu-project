"use client";
import React, { useState, useEffect, useCallback } from "react";
import ActivationEnergyGraph from "./ActivationEnergyGraph";
import LabTable from "./LabTable";

const EnzymeSimulation = () => {
  const [energyLevel, setEnergyLevel] = useState(0);
  const [isBound, setIsBound] = useState(false);
  const [isReacted, setIsReacted] = useState(false);
  const [selectedEnzyme, setSelectedEnzyme] = useState<any>(null);

  // 반응 성공 시 초기화 (재사용성)
  useEffect(() => {
    if (isReacted) {
      const timer = setTimeout(() => {
        setIsReacted(false);
        setEnergyLevel(0);
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [isReacted]);

  // 1. 에너지 감쇠 로직 조정 (밸런스 핵심)
  useEffect(() => {
    if (energyLevel > 0 && !isReacted) {
      const timer = setInterval(() => {
        setEnergyLevel(prev => {
          // 효소가 있을 때(isBound)는 에너지가 훨씬 천천히 빠지게 설정
          const resistance = isBound ? 0.4 : 1.8; 
          const decay = resistance + (prev / 40); // 분모를 키워 감쇠 폭을 줄임
          return Math.max(0, prev - decay);
        });
      }, 50);
      return () => clearInterval(timer);
    }
  }, [isReacted, energyLevel, isBound]);

  // 2. 클릭 시 에너지 주입 (클릭 파워 증폭)
  const handleSubstrateClick = useCallback(() => {
    if (isReacted) return;
    setEnergyLevel(prev => {
      // 피로도 계산: 100%에 가까울수록 상승폭이 줄어들지만, 효소 있을 땐 더 여유롭게 설정
      const fatigueLimit = isBound ? 1.2 : 1.0; 
      const fatigueFactor = Math.max(0.1, fatigueLimit - (prev / 100));
      
      // 효소 결합 시 클릭 한 번에 25%씩 차오르게 설정 (약 4~5번 연타면 성공)
      const efficiency = isBound ? 25 : 8; 
      return Math.min(100, prev + (efficiency * fatigueFactor));
    });
  }, [isReacted, isBound]);

  // 3. 반응 체크: 100% 도달 시 성공
  useEffect(() => {
    if (energyLevel >= 99.5 && !isReacted) {
      setIsReacted(true);
    }
  }, [energyLevel, isReacted]);

  return (
    <div className="flex flex-col items-center p-6 bg-slate-950 min-h-screen text-white font-sans">
      <div className="grid grid-cols-12 gap-8 w-full max-w-7xl h-[600px]">
        {/* 왼쪽: 실험대 */}
        <div className="col-span-5 h-full">
          <LabTable 
            onSubstrateClick={handleSubstrateClick}
            onBind={(enzyme: any) => { setSelectedEnzyme(enzyme); setIsBound(true); }}
            isBound={isBound}
            isReacted={isReacted}
            selectedEnzyme={selectedEnzyme}
          />
        </div>

        {/* 오른쪽: 그래프 & 에너지 바 */}
        <div className="col-span-7 flex flex-col gap-6">
          <div className="flex-1 bg-slate-900 rounded-3xl p-8 border border-slate-800 shadow-2xl relative">
            <ActivationEnergyGraph 
              energyLevel={energyLevel}
              isBound={isBound}
              reduction={0.4} // 3/5 크기를 시각적으로 표현
              isReacted={isReacted}
            />
          </div>

          <div className="flex flex-col gap-3 h-32 justify-end">
             <div className="flex justify-between items-end px-2">
                <span className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">
                   {isBound ? "Activation Energy Barrier Lowered" : "High Activation Energy State"}
                </span>
                <span className={`text-xs font-mono ${energyLevel > 90 ? 'text-emerald-400' : 'text-slate-400'}`}>
                   {Math.floor(energyLevel)}% / 100%
                </span>
             </div>
             
             {/* 게이지 바: 효소 결합 시 60% 크기로 축소 */}
             <div 
               className={`bg-slate-900 p-4 rounded-2xl border transition-all duration-700 ease-in-out
                ${isBound ? 'border-emerald-700 shadow-[0_0_20px_rgba(16,185,129,0.2)]' : 'border-slate-800'}`}
               style={{ width: isBound ? "60%" : "100%" }}
             >
                <div className="w-full h-4 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                  <div 
                    className={`h-full transition-all duration-75 ${isBound ? 'bg-gradient-to-r from-emerald-500 to-teal-300' : 'bg-red-500'}`}
                    style={{ width: `${energyLevel}%` }}
                  />
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnzymeSimulation;