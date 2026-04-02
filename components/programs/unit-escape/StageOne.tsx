"use client";

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// 실제 기기 라벨처럼 보이게 하는 상세 데이터 구성
const searchObjects = [
  { 
    id: 'fridge', zone: 'lab', name: '시약 냉장고', x: 11, y: 55,
    image: '/images/programs/unit-escape/zoom_fridge.png',
    texts: [
      { text: "시약 냉장고 정보", top: '27%', left: '40%', size: '24px', rotate: '0deg', color: 'text-slate-700 font-bold' },
      { text: "모델명: BIO-REF-X2", top: '38%', left: '25%', size: '20px', rotate: '0deg', color: 'text-slate-800' },
      { text: "일련번호: 2026-SI-001", top: '46%', left: '25%', size: '20px', rotate: '0deg', color: 'text-slate-800' },
      { text: "정격 전류: 2.5 A", top: '54%', left: '25%', size: '20px', rotate: '-1deg', color: 'text-slate-800' },
      { text: "설정 온도: 277 K", top: '62%', left: '25%', size: '20px', rotate: '1deg', color: 'text-slate-800' },
      { text: "현재 내부 온도: 4 ℃", top: '70%', left: '25%', size: '20px', rotate: '0deg', color: 'text-slate-800' },
      { text: "담당자: 김연구원", top: '78%', left: '25%', size: '20px', rotate: '0deg', color: 'text-slate-800' }
    ],
    units: [
      { id: 'A', top: '54%', left: '41%', width: '5%', height: '7%' },
      { id: 'K', top: '62%', left: '42%', width: '5%', height: '7%' },
      { id: 'degC', top: '70.2%', left: '46%', width: '5%', height: '7%' }
    ]
  },
  { 
    id: 'monitor', zone: 'lab', name: '분석 장비 모니터', x: 69, y: 39,
    image: '/images/programs/unit-escape/zoom_monitor.png',
    texts: [
      { text: "시스템 상태: 정상 작동 중", top: '7%', left: '58%', size: '19px', rotate: '0deg', color: 'text-cyan-400 font-bold' },
      { text: "화면 주사율: 144 Hz", top: '15%', left: '29%', size: '17px', rotate: '0deg', color: 'text-cyan-300' },
      { text: "소비 전력: 450 W (Peak)", top: '24%', left: '29%', size: '17px', rotate: '0deg', color: 'text-cyan-300' },
      { text: "내부 진공도: 101,325 Pa", top: '33%', left: '29%', size: '17px', rotate: '0deg', color: 'text-cyan-300' },
      { text: "최근 동기화: 2026.03.02", top: '57%', left: '29%', size: '15px', rotate: '0deg', color: 'text-cyan-500' },
      { text: "※ 주의\n허가된 연구원만 조작할 것", top: '65%', left: '29%', size: '15px', rotate: '0deg', color: 'text-blue-400 font-bold' }
    ],
    units: [
      { id: 'Hz', top: '14.5%', left: '45%', width: '6%', height: '8%' },
      { id: 'W', top: '23.5%', left: '43.5%', width: '6%', height: '8%' },
      { id: 'Pa', top: '32.5%', left: '49.5%', width: '6%', height: '8%' }
    ]
  },
  { 
    id: 'reagent', zone: 'lab', name: '시약병 및 전자 저울', x: 55, y: 64,
    image: '/images/programs/unit-escape/zoom_reagent.png',
    texts: [
      { text: "자체 제조 샘플", top: '52%', left: '15%', size: '17px', rotate: '0deg', color: 'text-slate-800 font-black font-bold' },
      { text: "(HCl)", top: '57%', left: '19.7%', size: '17px', rotate: '0deg', color: 'text-slate-800 font-black font-bold' },
      { text: "물질량: 1.0 mol", top: '64%', left: '15%', size: '15px', rotate: '0deg', color: 'text-slate-800' },
      { text: "제조자: 김연구원", top: '69%', left: '15%', size: '15px', rotate: '0deg', color: 'text-slate-700' },
      { text: "제조일: 26.03.01", top: '74%', left: '15%', size: '15px', rotate: '0deg', color: 'text-slate-700' },
      { text: "0.00", top: '65%', left: '66%', size: '39px', rotate: '-6deg', color: 'text-white font-bold' },
      { text: "* 최대 측정: 2.0 kg", top: '77.5%', left: '66%', size: '13px', rotate: '-6deg', color: 'text-slate-800' }
    ],
    units: [
      { id: 'mol', top: '63%', left: '23.7%', width: '6%', height: '8%' },
      { id: 'kg', top: '75.2%', left: '77%', width: '6%', height: '8%' }
    ]
  },
  { 
    id: 'lantern', zone: 'lab', name: '비상 랜턴', x: 93, y: 37,
    image: '/images/programs/unit-escape/zoom_lantern.png',
    texts: [
      { text: "비상 랜턴 취급 설명서", top: '36%', left: '14%', size: '20px', rotate: '-17deg', color: 'text-slate-800 font-bold' },
      { text: "최대 광도: 800 cd", top: '45%', left: '18%', size: '18px', rotate: '-17deg', color: 'text-slate-800' },
      { text: "<사용 방법>", top: '53%', left: '20%', size: '18px', rotate: '-17deg', color: 'text-slate-800' },
      { text: "전원 버튼을 길게 누르면", top: '55%', left: '22%', size: '17px', rotate: '-18deg', color: 'text-slate-800' },
      { text: "랜턴이 On/Off됩니다.", top: '60%', left: '24%', size: '17px', rotate: '-18deg', color: 'text-slate-800' },
      { text: "※ 주의", top: '70%', left: '26%', size: '16px', rotate: '-19deg', color: 'text-red-700' },
      { text: "눈에 직접 비추지 마시오.", top: '70%', left: '28%', size: '16px', rotate: '-19deg', color: 'text-red-700' }
    ],
    units: [
      { id: 'cd', top: '40.5%', left: '33%', width: '6%', height: '7%' }
    ]
  },
  { 
    id: 'snack', zone: 'office', name: '간식 코너', x: 49, y: 57,
    image: '/images/programs/unit-escape/zoom_snack.png',
    texts: [
      { text: "단 하나로", top: '45%', left: '52.5%', size: '13px', rotate: '-27deg', color: 'text-slate-800' },
      { text: "1,046 J의", top: '47.2%', left: '51.5%', size: '22px', rotate: '-27deg', color: 'text-slate-800' },
      { text: "에너지를!", top: '53.5%', left: '55%', size: '13px', rotate: '-27deg', color: 'text-slate-800' },
      { text: "총 열량", top: '51%', left: '68%', size: '14px', rotate: '0deg', color: 'text-slate-800' },
      { text: "250", top: '54.5%', left: '70%', size: '23px', rotate: '0deg', color: 'text-slate-800' }
    ],
    units: [
      { id: 'cal', top: '56%', left: '75.5%', width: '6%', height: '7%' },
      { id: 'J', top: '46.5%', left: '57.5%', width: '5%', height: '7%' }
    ]
  },
  { 
    id: 'manual', zone: 'office', name: '비상 안내판', x: 13, y: 22,
    image: '/images/programs/unit-escape/zoom_manual.png',
    texts: [
      { text: "< 대피로 안내 >", top: '59%', left: '40%', size: '26px', rotate: '3deg', color: 'text-slate-800 font-black' },
      { text: "녹색 유도선을 따라 이동하시오.", top: '72%', left: '32%', size: '18px', rotate: '3deg', color: 'text-slate-600' },
      { text: "비상구까지 거리: 10 m", top: '80%', left: '32%', size: '24px', rotate: '2deg', color: 'text-slate-800 font-bold' }
    ],
    units: [
      { id: 'm', top: '82.5%', left: '61%', width: '5%', height: '7%' }
    ]
  },
  { 
    id: 'stopwatch', zone: 'office', name: '연구 데스크 (스톱워치)', x: 72, y: 72,
    image: '/images/programs/unit-escape/zoom_stopwatch.png',
    texts: [
      { text: "연구 기록지", top: '29%', left: '45%', size: '23px', rotate: '-15deg', color: 'text-slate-800 font-bold' },
      { text: "측정일: 2026.03.02", top: '32.5%', left: '53%', size: '18px', rotate: '-15deg', color: 'text-slate-500' },
      { text: "피실험자: 이oo(25)", top: '44%', left: '43%', size: '20px', rotate: '-15deg', color: 'text-slate-800' },
      { text: "악력 측정 기준: 450 N", top: '50%', left: '46%', size: '20px', rotate: '-15deg', color: 'text-slate-800' },
      { text: "도달 시간:", top: '60%', left: '49%', size: '20px', rotate: '-15deg', color: 'text-slate-800' },
      { text: "12.5 s", top: '52.7%', left: '16.5%', size: '28px', rotate: '-19deg', color: 'text-slate-800 font-mono font-bold' }
    ],
    units: [
      { id: 'N', top: '44%', left: '69%', width: '5%', height: '7%' },
      { id: 's', top: '50.5%', left: '26%', width: '5%', height: '8%' }
    ]
  }
];

const allUnitIds = ['m', 'kg', 's', 'A', 'K', 'mol', 'cd', 'N', 'J', 'W', 'Pa', 'Hz', 'degC', 'cal'];

export default function StageOne({ onSuccess, notify }: any) {
  const [currentZone, setCurrentZone] = useState<'lab' | 'office'>('lab');
  const [foundUnits, setFoundUnits] = useState<string[]>([]);
  
  // 💡 [핵심 추가] 동적으로 클릭된 실제 위치(정중앙)를 저장하여 기기별 오차를 0%로 만듭니다.
  const [foundMarkers, setFoundMarkers] = useState<{[key: string]: {x: number, y: number}}>({});
  
  const [activeObject, setActiveObject] = useState<any>(null);
  const [feedback, setFeedback] = useState<{ x: number, y: number, type: 'true' | 'false' } | null>(null);

  const zoomContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (feedback && feedback.type === 'false') {
      const timer = setTimeout(() => setFeedback(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  const handleAreaClick = (e: React.MouseEvent<HTMLDivElement> | any, unitId: string | null) => {
    e.stopPropagation();

    if (!zoomContainerRef.current) return;
    const rect = zoomContainerRef.current.getBoundingClientRect();
    
    let clientX = e.clientX;
    let clientY = e.clientY;

    if (e.nativeEvent && e.nativeEvent.touches && e.nativeEvent.touches.length > 0) {
      clientX = e.nativeEvent.touches[0].clientX;
      clientY = e.nativeEvent.touches[0].clientY;
    } else if (e.nativeEvent && e.nativeEvent.changedTouches && e.nativeEvent.changedTouches.length > 0) {
      clientX = e.nativeEvent.changedTouches[0].clientX;
      clientY = e.nativeEvent.changedTouches[0].clientY;
    }

    if (unitId) {
      // 💡 [핵심 수정] 클릭한 엘리먼트(텍스트 span 또는 투명 박스)의 실제 DOM 크기와 위치를 바탕으로 정중앙 계산!
      const targetRect = e.target.getBoundingClientRect();
      const centerX = ((targetRect.left + targetRect.width / 2 - rect.left) / rect.width) * 100;
      const centerY = ((targetRect.top + targetRect.height / 2 - rect.top) / rect.height) * 100;

      if (!foundUnits.includes(unitId)) {
        setFoundUnits(prev => [...prev, unitId]);
        // 마커가 표시될 완벽한 위치값을 상태로 저장합니다.
        setFoundMarkers(prev => ({ ...prev, [unitId]: { x: centerX, y: centerY } }));
        notify(`[데이터 수집 성공] ${unitId === 'degC' ? '℃' : unitId} 단위를 아카이브에 저장했습니다.`);
      }
      setFeedback({ x: centerX, y: centerY, type: 'true' });
    } else {
      const x = ((clientX - rect.left) / rect.width) * 100;
      const y = ((clientY - rect.top) / rect.height) * 100;
      setFeedback({ x, y, type: 'false' });
      notify(`[오류] 해당 부분에는 단위 데이터가 없습니다. 정확한 단위를 클릭하세요.`, true);
    }
  };

  const isAllCollected = allUnitIds.every(id => foundUnits.includes(id));

  // 💡 [핵심 추가] 텍스트 내에 단위가 있는지 분석해서 쪼개주는 스마트 렌더러
  const renderTextContent = (textObj: any, objUnits: any[]) => {
    const text = textObj.text;
    let targetUnit = null;
    let displayStr = "";
    
    for (const u of objUnits) {
      const searchStr = u.id === 'degC' ? '℃' : u.id;
      if (text.includes(searchStr)) {
        targetUnit = u.id;
        displayStr = searchStr;
        break;
      }
    }

    if (targetUnit) {
      const parts = text.split(displayStr);
      return (
        <>
          {parts[0]}
          <span 
            className="relative z-40 transition-colors" 
            // 💡 cursor: 'inherit'을 추가해 주변과 똑같은 십자선 커서를 유지하게 합니다.
            style={{ pointerEvents: 'auto', padding: '0.2em', margin: '-0.2em', cursor: 'inherit' }}
            onClick={(e) => handleAreaClick(e, targetUnit)}
          >
            {displayStr}
          </span>
          {parts[1]}
        </>
      );
    }
    return text;
  };

  return (
    <div className="flex-1 flex flex-col gap-4 overflow-hidden relative">
      <div className="mb-2">
        <h2 className="text-2xl font-bold text-blue-400">단계 1: 현장 조사</h2>
        <p className="text-slate-400 mt-1 text-sm">"연구소의 물체 속에 숨겨진 단위들을 찾아보세요."</p>
      </div>

      <div className="w-full aspect-[16/9] shrink-0 relative bg-black rounded-2xl border-2 border-slate-800 overflow-hidden shadow-2xl transition-all">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentZone}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0"
          >
            <img 
              src={`/images/programs/unit-escape/${currentZone === 'lab' ? 'bg_lab_zone.png' : 'bg_office_zone.png'}`} 
              className="absolute inset-0 w-full h-full pointer-events-none" alt="background"
            />

            {searchObjects.filter(obj => obj.zone === currentZone).map(obj => (
              <button
                key={obj.id}
                onClick={() => { setActiveObject(obj); setFeedback(null); }}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 group z-10"
                style={{ left: `${obj.x}%`, top: `${obj.y}%` }}
              >
                <img 
                  src="/images/programs/unit-escape/icon.png" 
                  alt="조사" 
                  className="w-16 h-16 rounded-full border-4 border-blue-400 animate-pulse shadow-[0_0_25px_rgba(96,165,250,0.7)] group-hover:scale-110 transition-transform" 
                />
                <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-blue-950/90 text-blue-200 text-xs px-3 py-1.5 rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-lg border border-blue-700">
                  {obj.name} 확대하기
                </span>
              </button>
            ))}
          </motion.div>
        </AnimatePresence>

        <button 
          onClick={() => setCurrentZone(currentZone === 'lab' ? 'office' : 'lab')}
          className="absolute right-6 top-1/2 -translate-y-1/2 bg-slate-900/80 hover:bg-slate-800 border-2 border-slate-700 text-white px-5 py-3 rounded-xl font-bold z-20 shadow-2xl transition-all hover:scale-105 active:scale-95"
        >
          {currentZone === 'lab' ? '사무 구역으로 ▶' : '◀ 실험 구역으로'}
        </button>

        <AnimatePresence>
          {activeObject && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/95 z-30 flex items-center justify-center p-8"
            >
              <div className="bg-slate-900 rounded-2xl border-2 border-blue-500 w-full max-w-[900px] flex flex-col relative overflow-hidden shadow-[0_0_60px_rgba(59,130,246,0.3)]">
                
                <div className="relative z-50 h-10 bg-slate-800 border-b border-slate-700 flex items-center px-4 shrink-0">
                  <span className="text-blue-300 font-bold text-sm">확대 중: {activeObject.name}</span>
                  <button onClick={() => setActiveObject(null)} className="ml-auto text-slate-400 text-3xl hover:text-white">×</button>
                </div>
                
                <div className="flex-1 min-h-0 w-full bg-black flex justify-center items-center overflow-hidden">
                  <div 
                    ref={zoomContainerRef}
                    className="relative w-full aspect-video cursor-crosshair overflow-hidden select-none" 
                    onClick={(e) => handleAreaClick(e, null)}
                  >
                    <img src={activeObject.image} className="absolute inset-0 w-full h-full pointer-events-none" alt="zoom" />
                    
                    {activeObject.texts.map((t: any, idx: number) => (
                    <span 
                      key={idx} 
                      className={`absolute whitespace-pre-wrap ${t.color}`} 
                      style={{ 
                        top: t.top, left: t.left, 
                        fontSize: t.size,
                        transform: `rotate(${t.rotate})`,
                        pointerEvents: 'none', // 텍스트 자체는 클릭 이벤트를 막지 않음 (자식 span에서만 auto로 풀림)
                        WebkitTextSizeAdjust: '100%',
                        letterSpacing: 'normal',
                        fontFamily: 'sans-serif'
                      }}
                    >
                      {/* 텍스트 렌더러에 태워서 단위 부분만 분리 */}
                      {renderTextContent(t, activeObject.units)}
                    </span>
                  ))}

                    {/* 💡 [스마트 수정] 텍스트에 속하지 않은(예: 이미지 자체에 적힌 'cal') 단위만 투명 박스로 남김 */}
                    {activeObject.units.filter((u: any) => {
                      const isInText = activeObject.texts.some((t: any) => t.text.includes(u.id === 'degC' ? '℃' : u.id));
                      return !isInText;
                    }).map((u: any) => (
                      <div
                        key={u.id}
                        onClick={(e) => handleAreaClick(e, u.id)}
                        className="absolute transition-colors" // 💡 cursor-pointer 삭제
                        style={{ top: u.top, left: u.left, width: u.width, height: u.height, cursor: 'inherit' }}
                      />
                    ))}

                    <AnimatePresence>
                      {feedback && (
                        <motion.img
                          key={feedback.type + feedback.x + feedback.y}
                          initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }}
                          src={`/images/programs/unit-escape/${feedback.type}.png`}
                          className="absolute pointer-events-none z-50"
                          style={{ 
                            left: `calc(${feedback.x}% - 20px)`, 
                            top: `calc(${feedback.y}% - 20px)`, 
                            width: '40px', height: '40px' 
                          }}
                        />
                      )}
                    </AnimatePresence>
                    
                    {activeObject.units.filter((u:any) => foundUnits.includes(u.id)).map((u:any) => {
                       // 동적으로 측정해둔 정확한 좌표(마커)가 있으면 우선 사용, 없으면 데이터상 임시 좌표 사용
                       const marker = foundMarkers[u.id];
                       const centerX = marker ? marker.x : (parseFloat(u.left) + parseFloat(u.width) / 2);
                       const centerY = marker ? marker.y : (parseFloat(u.top) + parseFloat(u.height) / 2);
                       return (
                        <img 
                          key={'found-'+u.id}
                          src="/images/programs/unit-escape/true.png" 
                          className="absolute pointer-events-none z-30 opacity-80"
                          style={{ 
                            left: `calc(${centerX}% - 20px)`, 
                            top: `calc(${centerY}% - 20px)`, 
                            width: '40px', height: '40px' 
                          }}
                          alt="수집됨"
                        />
                       )
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="bg-slate-900/70 rounded-2xl border border-slate-800 p-4 flex flex-col shadow-inner transition-all">
        <div className="flex justify-between items-center mb-3 border-b border-slate-800 pb-2">
          <h3 className="text-lg text-blue-500 uppercase font-bold">수집된 단위 목록</h3>
          <div className="text-blue-300 font-bold text-lg">
            수집 개수: <span className="text-white">{foundUnits.length}</span> / {allUnitIds.length}
          </div>
        </div>
        
        <div 
          className="flex flex-nowrap overflow-x-auto gap-2 min-h-[50px] items-center bg-black/30 p-2 rounded-xl border border-slate-800 shadow-inner"
          // 모바일에서 스와이프는 부드럽게 되면서, 눈에 거슬리는 스크롤바는 숨겨줍니다.
          style={{ scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' }} 
        >
          {/* 크롬/사파리용 스크롤바 숨김 css 삽입 */}
          <style>{`div::-webkit-scrollbar { display: none; }`}</style>
          {foundUnits.length === 0 ? (
            <span className="text-slate-600 text-sm animate-pulse w-full text-center">확대 화면에서 단위를 클릭하여 수집하세요.</span>
          ) : (
            foundUnits.map(id => (
              <motion.div 
                key={id} 
                initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                // 💡 shrink-0 을 추가하여 박스가 찌그러지는 것을 방지합니다.
                className="shrink-0 px-4 py-2 rounded-lg border bg-blue-500/20 border-blue-400 text-blue-100 font-bold text-sm shadow-[0_0_10px_rgba(96,165,250,0.3)]"
              >
                {id === 'degC' ? '℃' : id}
              </motion.div>
            ))
          )}
        </div>
        
        {isAllCollected && (
          <button 
            onClick={onSuccess} 
            className="mt-4 w-full py-4 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white rounded-xl font-black text-xl animate-pulse transition-all shadow-xl shadow-blue-900/50"
          >
            데이터 분석기로 전송 →
          </button>
        )}
      </div>
    </div>
  );
}