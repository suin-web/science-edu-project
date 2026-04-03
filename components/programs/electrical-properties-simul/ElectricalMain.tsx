"use client";

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import ElectronAnimation from './ElectronAnimation';

// --- 타입 정의 ---
type MaterialType = 'conductor' | 'insulator' | 'semiconductor' | 'semiconductor-n' | 'semiconductor-p' | 'none';
interface Electron { id: number; x: number; y: number; speedX: number; speedY: number; color: string; }

// --- 예시 데이터 정의 ---
const examples = [
  { id: 'solar', name: '태양 전지판', desc: '빛 에너지를 전기로 바꿉니다.', energyAction: '태양광 비추기' },
  { id: 'usb', name: 'USB 메모리', desc: '데이터를 저장하는 장치입니다.', energyAction: '컴퓨터 연결 (전원 공급)' },
  { id: 'led', name: 'LED 회로', desc: '전기가 흐르면 빛을 냅니다.', energyAction: '스위치 켜기 (전지 연결)' },
];

const ElectricalMain = () => {
  // --- 상태 관리 ---
  const [currentExampleIdx, setCurrentExampleIdx] = useState(0);
  const [hoveredMaterial, setHoveredMaterial] = useState<MaterialType>('none');
  const [isEnergyOn, setIsEnergyOn] = useState(false);
  const [electrons, setElectrons] = useState<Electron[]>([]);
  const [showSolarCrossSection, setShowSolarCrossSection] = useState(false);
  const [viewOverallFlow, setViewOverallFlow] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  
  // [NEW] 화면 비율 축소를 위한 상태 추가
  const [scale, setScale] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true); // 브라우저에 컴포넌트가 나타나면 true로 변경
  }, []);

  const currentExample = examples[currentExampleIdx];

  // 초기화 로직
  useEffect(() => {
    setIsEnergyOn(false);
    setHoveredMaterial('none');
    setShowSolarCrossSection(false);
    setViewOverallFlow(false);
  }, [currentExampleIdx]);

  // [NEW/수정] 화면 크기에 따른 자동 비율 조절 (Scale) 로직
  // 가로와 세로 중 더 작은 쪽에 맞춰서 축소되도록 계산합니다.
  useEffect(() => {
      const handleResize = () => {
        // 기준이 되는 가장 예쁜 PC 해상도 (여백 포함)
        const baseWidth = 1400;
        const baseHeight = 850;
        
        const widthRatio = window.innerWidth / baseWidth;
        const heightRatio = window.innerHeight / baseHeight;
  
        // 가로, 세로 중 더 작은 창 크기에 맞춰 축소 비율 결정
        let newScale = Math.min(widthRatio, heightRatio);
        
        // 창이 아무리 커져도 원래 크기(1배) 이상으로 늘어나지 않게 제한
        if (newScale > 1) newScale = 1;
  
        setScale(newScale);
      };
  
      window.addEventListener('resize', handleResize);
      handleResize(); // 처음 렌더링될 때 1회 계산
  
      return () => window.removeEventListener('resize', handleResize);
    }, []);

  // --- 시뮬레이션 로직 (색상 변경 반영) ---
  useEffect(() => {
    let count = 5; let speedMult = 0.5; let electronColor = 'bg-slate-400';

    switch (hoveredMaterial) {
      case 'conductor': 
        count = 40; 
        speedMult = 3; 
        electronColor = isEnergyOn ? 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]' : 'bg-blue-500 shadow-[0_0_5px_#3b82f6]'; 
        break;
      case 'insulator': 
        count = 3; 
        speedMult = 0.1; 
        electronColor = 'bg-blue-500 opacity-50'; 
        break;
      case 'semiconductor': 
      case 'semiconductor-n': 
        if (isEnergyOn) { 
            count = 30; 
            speedMult = 2.5; 
            electronColor = 'bg-cyan-300 shadow-[0_0_15px_#67e8f9] border border-white'; 
        } else { 
            count = 20; 
            speedMult = 0.6; 
            electronColor = 'bg-blue-500 opacity-80'; 
        }
        break;
      case 'semiconductor-p': 
        if (isEnergyOn) { 
            count = 30; 
            speedMult = 2.5; 
            electronColor = 'bg-cyan-300 shadow-[0_0_15px_#67e8f9] border border-white'; 
        } else { 
            count = 4; 
            speedMult = 0.3; 
            electronColor = 'bg-blue-400 opacity-40'; 
        }
        break;
      case 'none': count = 0; break;
    }

    setElectrons(Array.from({ length: count }, (_, i) => ({
      id: i,
      x: Math.random() * 100, y: Math.random() * 100,
      speedX: (Math.random() - 0.5) * speedMult, speedY: (Math.random() - 0.5) * speedMult,
      color: electronColor
    })));
  }, [hoveredMaterial, isEnergyOn]);

  useEffect(() => {
    const timer = setInterval(() => {
      setElectrons(prev => prev.map(e => ({ ...e, x: (e.x + e.speedX + 100) % 100, y: (e.y + e.speedY + 100) % 100 })));
    }, 30);
    return () => clearInterval(timer);
  }, []);

  // --- 마우스 좌표 인식 핸들러 ---
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || viewOverallFlow) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left; const y = e.clientY - rect.top;
    const width = rect.width; const height = rect.height;

    if (x < 0 || x > width || y < 0 || y > height) { setHoveredMaterial('none'); return; }

    const target = e.target as HTMLElement;
    const materialTag = target.getAttribute('data-material') || target.closest('[data-material]')?.getAttribute('data-material');

    if (materialTag) {
      setHoveredMaterial(materialTag as MaterialType);
    } else {
      if (currentExample.id === 'led') {
        if (x > width * 0.45 && x < width * 0.55 && y < height * 0.5 && y > height * 0.3) {
           setHoveredMaterial('semiconductor');
           return;
        }
      }
      setHoveredMaterial('none');
    }
  };

  return (
    // 최상위 배경 컨테이너 (가운데 정렬, 남는 공간은 배경색 처리)
    <div className="fixed inset-0 w-full h-full bg-slate-100 flex items-center justify-center overflow-hidden mt-8">
      {/* 크기 조정(Scale) 래퍼 (무조건 가로 1400px, 세로 850px 고정 후 비율 축소) */}
      <div 
        className="flex-shrink-0"
        style={{ 
          width: '1400px', 
          height: '850px', 
          transform: `scale(${scale})`,
          // 가운데 정렬된 상태에서 축소되도록 기준점을 정중앙으로 설정
          transformOrigin: 'center center' 
        }}
      >
        <div className="flex flex-row h-full p-6 font-sans select-none relative gap-6">
          
          {/* 시뮬레이션 가이드 모달 */}
          {showGuide && isMounted && createPortal(
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
              <div 
                className="bg-white rounded-3xl p-10 shadow-2xl relative animate-fade-in-up"
                style={{ 
                  // 1. 가로 너비를 숫자로 딱 고정합니다 (예: 800px). 
                  // 이렇게 해야 창이 작아져도 글자가 밑으로 안 밀리고 '그림'처럼 줄어듭니다.
                  width: '800px', 
                  transform: `scale(${scale})`,
                  transformOrigin: 'center',
                  // 2. 혹시 모르니 내부에서 줄바꿈이 일어나지 않도록 최소 너비도 잡아줍니다.
                  minWidth: '800px'
                }}
              >
                {/* 헤더 */}
                <div className="text-center mb-8">
                  <span className="inline-block px-4 py-1.5 bg-blue-50 text-blue-600 font-bold text-xs rounded-full tracking-widest mb-3 uppercase">USER GUIDE</span>
                  <h2 className="text-3xl font-black text-slate-800">전자 시뮬레이션 가이드</h2>
                </div>
                
                {/* 내용 (스텝 1, 2, 3) */}
                <div className="space-y-6">
                  {/* Step 1 */}
                  <div className="flex gap-4">
                    <div className="w-8 h-8 shrink-0 rounded-full bg-orange-100 text-orange-500 font-bold flex items-center justify-center text-lg mt-0.5">1</div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-800 mb-1">관찰하고자 하는 사물 선택</h3>
                      <p className="text-slate-600 text-s leading-relaxed">태양 전지판, USB 메모리, LED 회로 중 전자의 모습을 관찰하고자 하는 사물을 선택하세요.</p>
                    </div>
                  </div>
                  
                  {/* Step 2 */}
                  <div className="flex gap-4">
                    <div className="w-8 h-8 shrink-0 rounded-full bg-blue-100 text-blue-500 font-bold flex items-center justify-center text-lg mt-0.5">2</div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-800 mb-1">전자 현미경을 이용한 관찰</h3>
                      <p className="text-slate-600 text-s leading-relaxed">왼쪽 화면의 물체를 클릭하여 도체, 부도체, 반도체에서의 전자를 비교해보세요.</p>
                      <p className="text-slate-400 text-sm mt-1 font-medium">(물체 바로 아래의 버튼으로 에너지 유무에 따른 전자 모습도 비교해보세요.)</p>
                    </div>
                  </div>
                  
                  {/* Step 3 */}
                  <div className="flex gap-4">
                    <div className="w-8 h-8 shrink-0 rounded-full bg-green-100 text-green-500 font-bold flex items-center justify-center text-lg mt-0.5">3</div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-800 mb-1">물체 속 전자 이동 관찰</h3>
                      <p className="text-slate-600 text-s leading-relaxed">전자 현미경 뷰 아래의 전체적인 전자 흐름 보기 버튼을 눌러 물체에서 전자가 이동하는<br/>모습을 관찰해보세요.</p>
                      <p className="text-slate-400 text-sm mt-1 font-medium">(물체 바로 아래의 버튼으로 에너지 유무에 따른 전자 모습도 비교해보세요.)</p>
                    </div>
                  </div>
                </div>

                {/* 시작 버튼 */}
                <div className="mt-10 flex justify-center">
                  <button 
                    onClick={() => setShowGuide(false)}
                    className="bg-slate-900 text-white font-bold py-4 px-16 rounded-2xl text-lg shadow-lg hover:bg-slate-800 transition-all hover:scale-105"
                  >
                    시뮬레이션 시작하기
                  </button>
                </div>

              </div>
            </div>,
            document.body
          )}

          {/* === 왼쪽 패널 === */}
          <div className="w-1/2 bg-white rounded-3xl p-6 shadow-xl border-2 border-slate-200 flex flex-col h-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">도체, 반도체, 부도체에서의 전자 관찰</h2>
              <button 
                onClick={() => setShowGuide(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border-2 border-slate-200 rounded-2xl text-slate-600 font-bold text-sm hover:bg-slate-50 transition-colors shadow-sm"
                title="가이드 보기"
              >
                <span className="w-4 h-4 flex items-center justify-center border-2 border-slate-500 text-slate-500 rounded-full text-[10px] font-black">?</span>
                도움말
              </button>
            </div>
            
            <div className="flex gap-2 mb-6 bg-slate-100 p-1 rounded-xl overflow-x-auto">
              {examples.map((ex, idx) => (
                <button key={ex.id} onClick={() => setCurrentExampleIdx(idx)}
                  className={`flex-1 py-2 px-4 rounded-lg font-bold transition-all whitespace-nowrap
                    ${currentExampleIdx === idx ? 'bg-white text-blue-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-700'}`}>
                  {ex.name}
                </button>
              ))}
            </div>
            <p className="text-slate-600 mb-4 font-medium">{currentExample.desc} 
              {currentExample.id === 'solar' && !showSolarCrossSection ? 
                <span className="text-sm text-blue-500 font-bold"> (아래 버튼을 눌러 전지판의 단면을 확인하세요)</span> :
                <span className="text-sm text-slate-400"> (각 부분을 클릭하여 자유 전자를 관찰하세요.)</span>
              }
            </p>

            <div ref={containerRef} onMouseMove={handleMouseMove} onMouseLeave={() => setHoveredMaterial('none')}
              className={`relative w-full aspect-[4/3] bg-slate-50 rounded-2xl overflow-hidden border-4 border-slate-200 mb-6 shadow-inner group flex items-center justify-center p-4
                ${currentExample.id === 'solar' && !showSolarCrossSection ? '' : 'cursor-crosshair'}`}
            >
              {viewOverallFlow && (
                <div className="absolute inset-0 z-50 pointer-events-none">
                  <div className="absolute inset-0 flex justify-center items-start pt-6">
                    <div className="text-center bg-slate-900/80 px-6 py-2 rounded-full backdrop-blur-sm border border-slate-700 shadow-xl">
                      <p className="text-cyan-400 font-bold text-lg animate-pulse mb-1">전체 전자 흐름 관찰 중</p>
                      <p className="text-slate-300 text-xs">개별 부위를 관찰하려면 버튼을 다시 눌러 해제하세요.</p>
                    </div>
                  </div>
                  <ElectronAnimation type={currentExample.id as 'solar'|'usb'|'led'} isEnergyOn={isEnergyOn} />
                </div>
              )}

              {/* 1. 태양 전지판 */}
              {currentExample.id === 'solar' && (
                <>
                  {!showSolarCrossSection ? (
                    /* === [전체 보기 모드] === */
                    <div className="relative w-full h-full flex items-end justify-center bg-gradient-to-b from-sky-300 to-sky-100 p-4">
                      <div className="flex gap-4 items-end pb-8">
                        {[...Array(3)].map((_, i) => (
                          <div key={i} className="w-28 h-40 bg-blue-900 border-4 border-gray-300 rounded-lg transform perspective-500 rotate-x-20 shadow-2xl relative overflow-hidden">
                            <div className="absolute inset-0 grid grid-cols-3 grid-rows-5 gap-0.5 opacity-60">
                               {[...Array(15)].map((_, j) => <div key={j} className="bg-blue-700"></div>)}
                            </div>
                            <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-4 h-12 bg-gray-400"></div>
                          </div>
                        ))}
                      </div>
                      <button onClick={() => setShowSolarCrossSection(true)}
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-blue-600 text-white font-bold py-3 px-8 rounded-full shadow-lg hover:bg-blue-700 transition-transform transform hover:scale-105 animate-bounce z-10">
                        태양 전지판 단면 확대하기
                      </button>
                    </div>
                  ) : (
                    /* === [단면 확대 모드] === */
                    <div className="relative w-full h-full bg-slate-200 rounded-lg shadow-md flex border-4 border-gray-400 overflow-hidden">
                      
                      {/* === [왼쪽] 태양광 패널 구조 === */}
                      <div className="flex-1 h-full flex flex-col relative z-10 shadow-sm">
                        <div className="h-[15%] bg-sky-100/50 border-b-4 border-sky-200 relative flex items-center justify-center backdrop-blur-sm z-30" data-material="insulator">
                          <Tag type="insulator" text="보호 유리" pos="bottom-left" />
                        </div>
                        <div className="h-[35%] bg-sky-300 relative border-b-2 border-blue-400 z-10 overflow-hidden" data-material="semiconductor-n">
                          <div className="absolute top-0 inset-x-0 h-[30%] flex justify-between pointer-events-none z-20">
                              {[...Array(7)].map((_, i) => (
                                <div key={i} className="w-[8%] h-full bg-gray-400 border-x border-b border-gray-500 shadow-sm flex items-center justify-center relative pointer-events-auto" data-material="conductor">
                                  {i === 1 && <Tag type="conductor" text="전면 전극 (-)" pos="bottom"/>}
                                </div>
                              ))}
                          </div>
                          <div className="absolute top-[40%] left-0 w-full h-full pointer-events-none"><Tag type="semiconductor" text="n형 반도체" pos="left"/></div>
                          <div className={`absolute inset-0 transition-opacity duration-500 pointer-events-none ${isEnergyOn ? 'opacity-100' : 'opacity-0'}`}>
                            <div className="w-full h-full bg-gradient-to-b from-yellow-200/40 to-transparent"></div>
                          </div>
                        </div>
                        <div className="flex-1 bg-blue-600 relative z-10 overflow-hidden" data-material="semiconductor-p">
                          <Tag type="semiconductor" text="p형 반도체" pos="left"/>
                        </div>
                        <div className="h-[15%] bg-gray-400 border-t-4 border-gray-500 relative flex items-center justify-center z-20 shadow-inner" data-material="conductor">
                          <Tag type="conductor" text="후면 전극 (+)" pos="left" />
                        </div>
                      </div> 

                      {/* === [오른쪽] 외부 회로 영역 === */}
                      <div className="w-32 flex-shrink-0 h-full bg-slate-100 relative z-0 flex items-center justify-center pointer-events-none">
                          <svg className="w-full h-full overflow-visible" viewBox="0 0 50 100" preserveAspectRatio="none">
                            <path d="M -2 20 H 25 V 40" fill="none" stroke="#334155" strokeWidth="3" />
                            <path d="M 25 60 V 92.5 H -2" fill="none" stroke="#334155" strokeWidth="3" />
                            <g transform="translate(25, 50)">
                              <circle r="10" fill={isEnergyOn ? "#fde047" : "#cbd5e1"} stroke="#475569" strokeWidth="2" className={`transition-colors duration-300 ${isEnergyOn ? 'drop-shadow-[0_0_15px_#facc15]' : ''}`} />
                              <path d="M -5 3 L -2.5 -3 L 0 3 L 2.5 -3 L 5 3" fill="none" stroke="#64748b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              <rect x="-5" y="9" width="10" height="5" fill="#475569" rx="1" />
                            </g>
                            {isEnergyOn && (
                              <g className="animate-pulse">
                                <path d="M 5 20 L 15 20 L 12 17 M 15 20 L 12 23" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M 20 92.5 L 10 92.5 L 13 89.5 M 10 92.5 L 13 95.5" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <text x="25" y="10" textAnchor="middle" fontSize="5" fontWeight="bold" fill="#ef4444">전자 흐름</text>
                              </g>
                            )}
                          </svg>
                      </div>
                      {isEnergyOn && <div className="absolute top-1 right-[100px] text-5xl animate-spin-slow z-40 drop-shadow-lg pointer-events-none">☀️</div>}
                      <button onClick={() => {setShowSolarCrossSection(false); setViewOverallFlow(false); }}
                        className="absolute top-2 left-2 bg-white/90 text-slate-700 font-bold py-1.5 px-4 rounded-full shadow-sm hover:bg-white text-sm z-50">
                        전체 보기
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* 2. USB 메모리 */}
              {currentExample.id === 'usb' && (
                <div className="relative w-full max-w-lg aspect-[3/1] flex items-center transform hover:scale-105 transition-transform duration-500">
                  <div className="w-[25%] h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-300 border-2 border-gray-400 rounded-l-lg flex flex-col justify-around items-center p-2 relative z-20 shadow-md" data-material="conductor">
                    <div className="w-3/4 h-1.5 bg-white border border-gray-300 rounded-sm pointer-events-none"></div>
                    <div className="w-3/4 h-1.5 bg-white border border-gray-300 rounded-sm pointer-events-none"></div>
                    <Tag type="conductor" text="금속 단자" pos="left" />
                  </div>
                  <div className="w-[70%] h-full bg-slate-800 rounded-r-xl border-2 border-slate-600 relative shadow-xl flex items-center justify-center ml-[-2px] z-10" data-material="insulator">
                    <Tag type="insulator" text="플라스틱 몸체" pos="top-right" />
                    <div className={`w-[40%] h-[50%] bg-black rounded border-2 border-green-600 flex items-center justify-center relative transition-all overflow-hidden ${isEnergyOn ? 'shadow-[0_0_25px_#22c55e]' : ''}`} data-material="semiconductor">
                       <div className="w-full h-full bg-green-900/80 grid grid-cols-4 grid-rows-2 gap-0.5 p-0.5 pointer-events-none">
                          {[...Array(8)].map((_,i) => <div key={i} className="bg-green-700/50"></div>)}
                       </div>
                       <Tag type="semiconductor" text="메모리 칩" pos="center"/>
                    </div>
                  </div>
                  {isEnergyOn && <div className="absolute left-2 top-1/2 -translate-y-1/2 -translate-x-full text-5xl animate-pulse pointer-events-none">⚡</div>}
                </div>
              )}

              {/* 3. LED 회로 */}
              {currentExample.id === 'led' && (
                <div className="relative w-full h-full flex flex-col items-center justify-center">
                  <div className="relative flex flex-col items-center justify-center w-full">
                    <div className={`w-32 h-40 bg-red-500/70 rounded-t-[4rem] relative overflow-hidden transition-all duration-300 border-2 border-red-400 flex items-center justify-center z-20 backdrop-blur-md ${isEnergyOn ? 'shadow-[0_0_60px_rgba(239,68,68,0.8)] brightness-110' : ''}`} data-material="insulator">
                       <div className="absolute top-4 right-4 w-4 h-12 bg-white/30 rounded-full rotate-12 pointer-events-none"></div>
                       <Tag type="insulator" text="LED 캡" pos="top"/>
                       <div className="w-16 h-16 bg-black border-2 border-gray-600 flex items-center justify-center z-30 shadow-inner mt-10 cursor-pointer" data-material="semiconductor">
                          <div className={`w-full h-full bg-yellow-300 transition-opacity duration-300 pointer-events-none ${isEnergyOn ? 'opacity-80 animate-pulse' : 'opacity-0'}`}></div>
                          <Tag type="semiconductor" text="반도체 칩" pos="center"/>
                       </div>
                    </div>
                    <div className="flex justify-center items-start w-full -mt-1 z-10 gap-16">
                       <div className="flex items-start justify-end flex-1">
                          <div className="flex items-center mt-2">
                             <div className="w-60 h-6 bg-red-600 rounded-l-lg border-y border-red-700 flex items-center justify-center shadow-md relative" data-material="insulator">
                                <span className="text-white/50 text-xs font-bold pointer-events-none">피복</span>
                                <Tag type="insulator" text="피복" pos="bottom"/>
                             </div>
                             <div className="w-12 h-3 bg-amber-500 border-y border-amber-600 shadow-sm relative" data-material="conductor">
                                <Tag type="conductor" text="구리선" pos="top"/>
                             </div>
                          </div>
                          <div className="w-2.5 h-12 bg-gray-800 relative z-20" data-material="conductor">
                             <Tag type="conductor" text="다리" pos="below"/>
                          </div>
                       </div>
                       <div className="flex items-start justify-start flex-1">
                          <div className="w-2.5 h-12 bg-gray-800 relative z-20" data-material="conductor">
                             <Tag type="conductor" text="다리" pos="below"/>
                          </div>
                          <div className="flex items-center mt-2">
                             <div className="w-12 h-3 bg-amber-500 border-y border-amber-600 shadow-sm relative" data-material="conductor">
                                <Tag type="conductor" text="구리선" pos="top"/>
                             </div>
                             <div className="w-60 h-6 bg-red-600 rounded-r-lg border-y border-red-700 flex items-center justify-center shadow-md relative" data-material="insulator">
                                <span className="text-white/50 text-xs font-bold pointer-events-none">피복</span>
                                <Tag type="insulator" text="피복" pos="bottom"/>
                             </div>
                          </div>
                       </div>
                    </div>
                  </div>
                  {isEnergyOn && (<div className="absolute bottom-[19%] left-0 text-5xl animate-pulse pointer-events-none drop-shadow-xl z-50">🔋</div>)}
                </div>
              )}
              
              <div className={`absolute inset-0 pointer-events-none transition-colors duration-300 mix-blend-overlay z-40 ${hoveredMaterial === 'conductor' ? 'bg-blue-400/20' : hoveredMaterial === 'insulator' ? 'bg-red-400/20' : hoveredMaterial === 'semiconductor' ? 'bg-yellow-400/20' : 'bg-transparent'}`}></div>
            </div>

            {/* 하단 컨트롤 바 */}
            <div className="mt-auto relative">
              
              {/* ▼▼▼ 물체 뷰 범례: 전체 보기 모드일 때만 표시 ▼▼▼ */}
              {viewOverallFlow && (
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 flex items-center gap-3 text-sm font-bold text-slate-500 bg-slate-100 px-4 py-1.5 rounded-full border border-slate-300 shadow-sm whitespace-nowrap">
                   <div className="flex items-center gap-1">
                     <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div> <span>전자</span>
                   </div>
                   {isEnergyOn && (
                      <div className="flex items-center gap-1 border-l border-slate-300 pl-3">
                        <div className="w-2.5 h-2.5 rounded-full bg-cyan-300 shadow-[0_0_5px_#22d3ee]"></div> <span>에너지 받은 전자</span>
                      </div>
                   )}
                </div>
              )}

              <button onClick={() => setIsEnergyOn(!isEnergyOn)}
                disabled={currentExample.id === 'solar' && !showSolarCrossSection}
                className={`w-full py-4 rounded-2xl font-black text-lg transition-all transform active:scale-95 flex items-center justify-center gap-2 shadow-md
                  ${currentExample.id === 'solar' && !showSolarCrossSection ? 'bg-slate-300 text-slate-500 cursor-not-allowed' :
                    isEnergyOn ? 'bg-yellow-500 text-slate-900 shadow-[0_0_15px_rgba(250,204,21,0.6)]' : 'bg-slate-700 text-white hover:bg-slate-800'}`}>
                <span>{isEnergyOn ? `${currentExample.energyAction} 중!` : `${currentExample.energyAction}`}</span>
              </button>
              
            </div>
          </div>

          {/* === 오른쪽 패널 === */}
          <div className="w-1/2 bg-slate-800 rounded-3xl p-6 shadow-xl border-4 border-slate-700 flex flex-col items-center relative overflow-hidden h-full">
            
            {/* 상단 텍스트 및 현미경을 감싸는 컨테이너 (중앙 정렬용) */}
            <div className="w-full flex flex-col items-center justify-start pt-8 flex-1">
                
                <div className="w-full text-center z-20 pointer-events-none">
                    <h3 className="text-2xl font-bold text-white mb-2 flex items-center justify-center gap-2 mt-5">전자 현미경 뷰</h3>
                    
                    <div className={`inline-flex items-center mt-5 gap-2 px-5 py-3 rounded-full text-lg font-bold shadow-lg transition-all
                        ${hoveredMaterial === 'conductor' ? 'bg-blue-100 text-blue-800' : 
                        hoveredMaterial === 'insulator' ? 'bg-red-100 text-red-800' : 
                        hoveredMaterial?.includes('semiconductor') ? 'bg-yellow-100 text-yellow-900' : 
                        'bg-slate-600 text-slate-300'}`}>
                        
                        {/* 텍스트 표시 로직 */}
                        {viewOverallFlow ? '전체 전자 흐름 관찰 중' : 
                        hoveredMaterial === 'none' ? (currentExample.id === 'solar' && !showSolarCrossSection ? '단면을 확대해주세요.' : '왼쪽 그림에 마우스를 올려보세요.') : 
                        <>
                        {hoveredMaterial === 'conductor' ? '도체' : 
                            hoveredMaterial === 'insulator' ? '부도체' : 
                            hoveredMaterial === 'semiconductor-n' ? 'n형 반도체 (전자 많음)' : 
                            hoveredMaterial === 'semiconductor-p' ? (
                                isEnergyOn 
                                    ? 'p형 반도체 (빛 에너지를 받아 자유 전자가 방출되는 중)' 
                                    : 'p형 반도체 (전자 적음)'
                            ) : 
                            '반도체'}
                        </>}
                    </div>

                    {/* 상태 메시지 */}
                    <div className="h-6 mt-4 flex items-center justify-center">
                        {hoveredMaterial?.includes('semiconductor') && isEnergyOn && (
                            <p className="text-yellow-300 text-sm font-bold animate-pulse drop-shadow">에너지를 받아 전자가 활발해졌어요!</p>
                        )}
                    </div>
                </div>

                {/* 전자 현미경 원형 뷰 */}
                <div className={`relative w-full max-w-[350px] aspect-square rounded-full border-[10px] overflow-hidden shadow-2xl mt-10 mb-10 transition-all duration-500 bg-slate-900/80
                    ${hoveredMaterial?.includes('semiconductor') && isEnergyOn ? 'border-yellow-400 shadow-[0_0_40px_#fbbf24]' : 
                    hoveredMaterial === 'conductor' ? 'border-blue-400' : 
                    hoveredMaterial === 'insulator' ? 'border-red-400' : 
                    'border-slate-600'}`}>
                    
                    {/* 배경 그리드: p형(양공)일 때 회색, 그 외엔 빨간색(핵) */}
                    <div className="absolute inset-0 grid grid-cols-4 grid-rows-4 p-8 opacity-20 transition-opacity duration-500 group-[.semiconductor-on]:opacity-40">
                        {Array.from({ length: 16 }).map((_, i) => (
                          <div key={i} className="flex items-center justify-center">
                            <div className={`w-4 h-4 rounded-full shadow-inner ${hoveredMaterial === 'semiconductor-p' ? 'bg-gray-400' : 'bg-red-500'}`} />
                          </div>
                        ))}
                    </div>
                    
                    {electrons.map((e: any) => (
                        <div key={e.id} className={`absolute w-2 h-2 rounded-full transition-all duration-300 ${e.color} shadow-sm border border-white/20`}
                        style={{ left: `${e.x}%`, top: `${e.y}%`, transform: 'translate(-50%, -50%)' }} />
                    ))}
                    
                    {hoveredMaterial === 'none' && <div className="absolute inset-0 flex items-center justify-center text-slate-500 font-bold text-lg">
                        {currentExample.id === 'solar' && !showSolarCrossSection ? '단면 확대 필요' : '관찰 대기 중...'}
                    </div>}
                </div>

            </div>

            {/* 하단 버튼 영역 */}
            <div className="w-full mt-auto z-20 relative">
                
                {/* ▼▼▼ 현미경 뷰 범례 ▼▼▼ */}
                <div className="absolute -top-14 left-1/2 -translate-x-1/2 flex items-center text-sm font-bold text-slate-300 bg-slate-900/80 gap-3 px-4 py-1.5 rounded-full border border-slate-700 backdrop-blur-sm whitespace-nowrap shadow-md">
                   <div className="flex items-center gap-1">
                     <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div> <span>원자핵</span>
                   </div>
                   <div className="flex items-center gap-1 border-l border-slate-700 pl-3">
                     <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div> <span>전자</span>
                   </div>
                   {isEnergyOn && (
                      <div className="flex items-center gap-1 border-l border-slate-700 pl-3">
                        <div className="w-2.5 h-2.5 rounded-full bg-cyan-300 shadow-[0_0_5px_#22d3ee]"></div> <span>에너지↑</span>
                      </div>
                   )}
                </div>

                {!(currentExample.id === 'solar' && !showSolarCrossSection) ? (
                    <button onClick={() => setViewOverallFlow(!viewOverallFlow)}
                        className={`w-full py-4 rounded-xl font-bold text-lg transition-all flex items-center justify-center gap-2 border-2
                        ${viewOverallFlow ? 'bg-indigo-600 text-white border-indigo-400 shadow-[0_0_15px_#6366f1]' : 'bg-slate-700 text-slate-300 border-slate-600 hover:bg-slate-600'}`}>
                        <span>{viewOverallFlow ? '개별 관찰 모드로 돌아가기' : '전체적인 전자 흐름 보기'}</span>
                    </button>
                ) : (
                    <div className="w-full py-4 rounded-xl border-2 border-transparent select-none text-transparent">
                        공간 차지용 더미
                    </div>
                )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 라벨 컴포넌트
const Tag = ({ type, text, pos = 'center' }: { type: MaterialType, text: string, pos?: string }) => {
  const colors = { conductor: 'bg-blue-600', insulator: 'bg-red-600', semiconductor: 'bg-yellow-600', 'semiconductor-n': 'bg-sky-500', 'semiconductor-p': 'bg-blue-700', none: '' };
  const posClasses: Record<string, string> = {
    center: 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2', top: 'top-2 left-1/2 -translate-x-1/2', bottom: 'bottom-2 left-1/2 -translate-x-1/2',
    left: 'top-1/2 left-2 -translate-y-1/2', right: 'top-1/2 right-2 -translate-y-1/2', 'top-left': 'top-2 left-2', 'top-right': 'top-2 right-2',
    'bottom-left': 'bottom-2 left-2', 'bottom-right': 'bottom-2 right-2',
    'below': '-bottom-[30px] left-1/2 -translate-x-1/2'
  };
  return (
    <span className={`absolute ${posClasses[pos] || posClasses.center} px-2.5 py-1 rounded-md text-xs font-bold text-white shadow-md pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap border border-white/20 ${colors[type]}`}>
      {text}
    </span>
  );
};

export default ElectricalMain;