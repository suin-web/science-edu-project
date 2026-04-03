'use client';

import React, { useState, useEffect } from 'react';
import MineralSimulator from './MineralSimulator';
import { MINERALS } from './MineralData';

export default function SilicateMain() {
  const [currentMineral, setCurrentMineral] = useState('olivine');
  const [isSmashed, setIsSmashed] = useState(false);
  const [showMacro, setShowMacro] = useState(false);
  const [showGuide, setShowGuide] = useState(true);

  // --- [핵심 로직] 화면 비율에 따른 줌(Scale) 조절 ---
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const handleResize = () => {
      const baseWidth = 1200;
      const baseHeight = 900;
      
      // [수정 1] 사이트 기본 헤더의 대략적인 높이 (픽셀 단위, 필요에 따라 조절하세요)
      const headerHeight = 80; 

      const widthRatio = window.innerWidth / baseWidth;
      
      // [수정 2] 화면 전체 높이에서 헤더 높이만큼 뺀 공간만 가용 공간으로 계산합니다.
      const heightRatio = (window.innerHeight - headerHeight) / baseHeight;

      let newScale = Math.min(widthRatio, heightRatio);
      if (newScale > 1) newScale = 1;

      setScale(newScale);
    };

    window.addEventListener('resize', handleResize);
    handleResize(); // 처음 렌더링될 때 1회 계산

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const steps = [
    { id: 'olivine', label: '독립형', sub: '감람석' },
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
  const currentStep = steps.find(step => step.id === currentMineral);
  
  return (
    // [수정 1] flex 관련 클래스를 지우고, 기준점이 될 수 있게 `relative`를 추가합니다.
    <div className="w-screen h-screen bg-gradient-to-br from-slate-100 to-slate-100 font-sans relative overflow-hidden">
      
      {/* [수정 2] 비율 고정 컨테이너
        - absolute, left, transform(translateX)를 조합해 브라우저 크기와 상관없이 '무조건' 화면 정중앙에 핀을 꽂습니다.
        - top 속성으로 헤더 높이만큼 띄워줍니다. (가짜 헤더 div는 이제 필요 없습니다!)
      */}
      <div 
        style={{ 
          position: 'absolute',
          top: '80px',   // 사이트 상단 헤더의 높이만큼 띄워줍니다. (필요시 조절)
          left: '50%',   // 화면의 가로 딱 절반 위치로 밀어냅니다.
          // translateX(-50%)로 자신의 넓이의 절반만큼 다시 당겨와 완벽한 정중앙을 맞춘 뒤 축소(scale)합니다!
          transform: `translateX(-50%) scale(${scale})`, 
          transformOrigin: 'top center',
          width: '1200px',
          height: '900px' 
        }}
        className="flex flex-col justify-start"
      >
        
        {/* 상단 제목 및 도움말 영역 */}
        <div className="w-full flex justify-between items-start mb-6 px-6">
          <div className="text-left">
            <h1 className="text-4xl font-black text-slate-800 drop-shadow-sm mb-2">
              규산염 광물 관찰하기
            </h1>
            <p className="text-lg font-bold text-slate-600 opacity-90">
              규산염(SiO<sub>4</sub>) 사면체의 결합 형태에 따른 광물의 구조와 성질을 관찰해보세요.
            </p>
          </div>
          
          <button 
            onClick={() => setShowGuide(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-white rounded-2xl border-2 border-slate-200 shadow-sm hover:bg-slate-50 transition-colors text-slate-700 font-bold text-base"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
            </svg>
            도움말
          </button>
        </div>

        {/* 메인 프로그램 영역 */}
        <div className="w-full h-[800px] flex flex-row bg-white rounded-[40px] shadow-2xl overflow-hidden border-4 border-white">
          
          {/* 왼쪽 영역: 3D 시뮬레이터 */}
          <div className="relative flex-1 h-full bg-slate-800 border-r border-slate-700">
            
            <div className="absolute top-6 left-6 z-10 bg-white/90 backdrop-blur-md px-4 py-3 rounded-xl shadow-xl border border-slate-200 flex flex-col gap-2 pointer-events-none">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded-full bg-red-500 border border-red-700"></div>
                <span className="text-sm font-bold text-slate-800">산소 (Oxygen)</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded-full bg-slate-100 border border-slate-400"></div>
                <span className="text-sm font-bold text-slate-800">규소 (Silicon)</span>
              </div>
            </div>

            <MineralSimulator currentMineral={currentMineral} isSmashed={isSmashed} showMacro={showMacro} />
            
            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 w-full px-2 z-20">
              <div className="flex flex-wrap items-center justify-center gap-3 bg-white/95 backdrop-blur-md px-6 py-4 rounded-[30px] border border-slate-200 shadow-2xl">
                <div className="text-center text-slate-800 font-bold text-base">
                  규산염 사면체의<br />결합 유형
                </div>

                {steps.map((step) => (
                  <button
                    key={step.id}
                    onClick={() => handleStepChange(step.id)}
                    className={`flex flex-col items-center min-w-[100px] px-4 py-3 rounded-2xl transition-all border-2 ${
                      currentMineral === step.id 
                        ? 'bg-blue-600 border-blue-600 shadow-lg scale-105' 
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <span className={`font-extrabold text-base ${currentMineral === step.id ? 'text-white' : ''}`}>
                      {step.label}
                    </span>
                    <span className={`text-[12px] mt-0.5 ${currentMineral === step.id ? 'text-blue-200' : 'text-slate-400'}`}>
                      {step.sub}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 오른쪽 영역: 패널 (420px 고정) */}
          <div className="w-[420px] shrink-0 h-full bg-slate-900 flex flex-col p-10 text-white z-30 shadow-[-10px_0_30px_rgba(0,0,0,0.3)]">
            <div className="flex-1">
              <h2 className="mb-5">
                <span className="block text-xl font-bold text-blue-200 mb-2 opacity-90">
                  규산염(SiO<sub>4</sub>) 사면체의 {currentStep?.label} 형태,
                </span>
                <span className="block text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-300">
                  {currentStep?.sub}
                </span>
              </h2>
                
              <div className="bg-slate-800/80 p-6 rounded-[25px] mt-8 border border-slate-700 shadow-inner">
                {currentDef.desc.split('\n').map((line, idx) => (
                  <p key={idx} className="text-[16px] text-slate-300 leading-relaxed mb-3 last:mb-0">
                    {line}
                  </p>
                ))}
              </div>
            </div>

            <div className="mt-10 flex flex-col gap-5">
              <button 
                onClick={() => setShowMacro(!showMacro)}
                className={`w-full py-5 rounded-2xl font-bold transition-all border-2 text-lg ${
                  showMacro 
                    ? 'bg-blue-600/30 border-blue-500 text-blue-300' 
                    : 'bg-transparent border-slate-600 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {showMacro ? '광물 형태 숨기기' : '광물 형태 겹쳐보기'}
              </button>

              <button 
                onMouseDown={() => setIsSmashed(true)}
                onMouseUp={() => setIsSmashed(false)}
                onMouseLeave={() => setIsSmashed(false)}
                onTouchStart={() => setIsSmashed(true)}
                onTouchEnd={() => setIsSmashed(false)}
                className="w-full py-7 bg-gradient-to-r from-red-600 to-orange-500 active:scale-[0.97] text-white rounded-2xl font-black text-xl shadow-xl select-none cursor-pointer"
              >
                  <span className="block">망치로 광물 타격하기</span>
                  <span className="block text-sm font-medium opacity-80 mt-1">
                      (버튼을 꾹 누르세요)
                  </span>
              </button>
              <p className="text-sm text-slate-500 text-center font-medium">결합 구조에 따른 물리적 성질을 관찰하세요.</p>
            </div>
          </div>
        </div>
      </div>

      {/* 가이드 모달: 모달 창 자체도 가로축에 구겨지지 않게 shrink-0 추가 */}
      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
          <div 
            style={{ transform: `scale(${scale})` }}
            className="shrink-0 bg-white rounded-3xl shadow-2xl w-[640px] overflow-hidden animate-in fade-in zoom-in-95 duration-200"
          >
            <div className="p-8 pb-6">
              <div className="text-center mb-8">
                <span className="inline-block px-3 py-1 bg-blue-50 text-blue-600 font-black text-xs rounded-full tracking-widest mb-3 border border-blue-100">
                  USER GUIDE
                </span>
                <h2 className="text-2xl font-black text-slate-800">
                  규산염 광물 관찰 시뮬레이션 가이드
                </h2>
              </div>
              
              <div className="space-y-6 text-left">
                <div className="flex gap-4 items-start">
                  <div className="flex-shrink-0 w-7 h-7 rounded-full bg-orange-100 text-orange-500 font-black flex items-center justify-center text-sm mt-0.5">1</div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg mb-1">규산염 사면체의 결합 유형 선택</h3>
                    <p className="text-s text-slate-600 leading-relaxed">관찰하고자 하는 광물의 규산염 사면체 결합 유형(독립형, 단사슬 등)을<br/>선택하세요.</p>
                  </div>
                </div>
                
                <div className="flex gap-4 items-start">
                  <div className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-100 text-blue-500 font-black flex items-center justify-center text-sm mt-0.5">2</div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg mb-1">결합 구조 관찰하기</h3>
                    <p className="text-s text-slate-600 leading-relaxed mb-1">규산염 사면체의 결합 형태를 다양한 각도에서 관찰해보세요.</p>
                    <p className="text-sm text-slate-400 leading-relaxed">(광물 형태 겹쳐보기 버튼을 눌러 실제 광물의 형태를 볼 수 있어요.)</p>
                  </div>
                </div>
                
                <div className="flex gap-4 items-start">
                  <div className="flex-shrink-0 w-7 h-7 rounded-full bg-green-100 text-green-500 font-black flex items-center justify-center text-sm mt-0.5">3</div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg mb-1">망치로 광물 타격하기</h3>
                    <p className="text-s text-slate-600 leading-relaxed">망치로 타격하기 버튼을 꾹 눌러 쪼개지거나 깨지는 형태를 관찰해보세요.</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-6 bg-slate-50 flex justify-center border-t border-slate-100">
              <button 
                onClick={() => setShowGuide(false)}
                className="px-8 py-4 bg-slate-900 hover:bg-slate-800 active:scale-[0.98] transition-all text-white font-bold rounded-xl shadow-lg w-[240px]"
              >
                시뮬레이션 시작하기
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}