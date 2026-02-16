'use client';

import React, { useState } from 'react';
import MineralSimulator from './MineralSimulator';
import { MINERALS } from './MineralData';

export default function SilicateMain() {
  const [currentMineral, setCurrentMineral] = useState('olivine');
  const [isSmashed, setIsSmashed] = useState(false);
  const [showMacro, setShowMacro] = useState(false);

  // [피드백 7] 화살표 없이 깔끔한 버튼 구성
  const steps = [
    { id: 'olivine', label: '독립상', sub: '감람석' },
    { id: 'pyroxene', label: '단사슬', sub: '휘석' },
    { id: 'amphibole', label: '복사슬', sub: '각섬석' },
    { id: 'biotite', label: '판상', sub: '흑운모' },
    { id: 'quartz', label: '망상', sub: '석영' },
  ];

  const handleStepChange = (id: string) => {
    setIsSmashed(false); 
    setTimeout(() => setCurrentMineral(id), 200); 
  };

  const currentDef = MINERALS[currentMineral];

  return (
    // [피드백 3] 상단 고정 헤더를 피하기 위해 여백(pt-24) 및 높이 조절
    <div className="w-screen h-screen pt-24 pb-6 px-2 lg:px-6 bg-gradient-to-br from-slate-200 to-slate-400 font-sans flex items-center justify-center overflow-hidden">
      
      {/* 바깥쪽 흰색 프로그램 틀이 시뮬레이터를 돋보이게 감싸줍니다. */}
      <div className="w-full max-w-7xl h-full max-h-[800px] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col lg:flex-row border-4 border-white">
        
        {/* 왼쪽: 메인 3D 시뮬레이터 (어두운 배경) */}
        <div className="flex-1 relative bg-slate-800 rounded-t-2xl lg:rounded-l-2xl lg:rounded-tr-none overflow-hidden">
          
          {/* [피드백 1] 규소/산소 범례(Legend) 명확히 표시 */}
          <div className="absolute top-4 left-4 z-10 bg-white/90 backdrop-blur-md px-4 py-3 rounded-xl shadow-lg border border-slate-300 flex flex-col gap-2 pointer-events-none">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full bg-red-500 shadow-sm border border-red-700"></div>
              <span className="text-sm font-bold text-slate-800">산소 (Oxygen)</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full bg-slate-100 shadow-sm border border-slate-400"></div>
              <span className="text-sm font-bold text-slate-800">규소 (Silicon)</span>
            </div>
          </div>

          <MineralSimulator currentMineral={currentMineral} isSmashed={isSmashed} showMacro={showMacro} />
          
          {/* 하단 진화 버튼 컨트롤러 */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2 bg-white/90 backdrop-blur-md px-5 py-3 rounded-2xl border border-slate-300 shadow-xl w-11/12 max-w-2xl">
            {steps.map((step) => (
              <button
                key={step.id}
                onClick={() => handleStepChange(step.id)}
                // [피드백 1] 화살표를 빼고, 버튼 안눌렀을 때도 구분 가능하도록 테두리(border) 추가
                className={`flex flex-col items-center px-4 py-2 rounded-xl transition-all border-2 ${
                  currentMineral === step.id 
                    ? 'bg-blue-600 border-blue-600 shadow-md transform scale-105' 
                    : 'bg-white border-slate-300 hover:bg-slate-100 text-slate-600'
                }`}
              >
                <span className={`font-extrabold text-sm sm:text-base ${currentMineral === step.id ? 'text-white' : ''}`}>{step.label}</span>
                <span className={`text-[10px] sm:text-xs mt-0.5 ${currentMineral === step.id ? 'text-blue-200' : 'text-slate-500'}`}>{step.sub}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 오른쪽: 설명 및 도구 패널 */}
        <div className="w-full lg:w-[420px] bg-slate-900 flex flex-col p-6 lg:p-8 text-white z-10 shadow-[-10px_0_20px_rgba(0,0,0,0.2)]">
          
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            <h2 className="text-3xl font-extrabold mb-2 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-300">
              {currentDef.name}
            </h2>
            <div className="bg-slate-800/80 p-5 rounded-2xl mt-6 border border-slate-700 shadow-inner">
              {currentDef.desc.split('\n').map((line, idx) => (
                <p key={idx} className="text-[15px] text-slate-300 leading-relaxed mb-2 last:mb-0">
                  {line}
                </p>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-4">
            <button 
              onClick={() => setShowMacro(!showMacro)}
              className={`w-full py-4 rounded-xl font-bold transition-all border-2 ${
                showMacro 
                  ? 'bg-blue-600/30 border-blue-500 text-blue-300' 
                  : 'bg-transparent border-slate-500 text-slate-300 hover:bg-slate-800 hover:border-slate-400'
              }`}
            >
              {showMacro ? '🔍 거시 광물 숨기기' : '🔍 거시 광물 겹쳐보기'}
            </button>

            <button 
              onMouseDown={() => setIsSmashed(true)}
              onMouseUp={() => setIsSmashed(false)}
              onMouseLeave={() => setIsSmashed(false)}
              onTouchStart={() => setIsSmashed(true)}
              onTouchEnd={() => setIsSmashed(false)}
              className="w-full py-6 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 active:scale-[0.98] text-white rounded-xl font-extrabold text-xl shadow-[0_5px_20px_rgba(220,38,38,0.5)] transition-transform select-none cursor-pointer"
            >
              🔨 망치로 타격하기 (꾹 누르기)
            </button>
            <p className="text-xs text-slate-400 text-center">결합 구조에 따른 물리적 성질을 관찰하세요.</p>
          </div>

        </div>
      </div>
    </div>
  );
}