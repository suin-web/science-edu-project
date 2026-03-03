"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// 실제 기기 라벨처럼 보이게 하는 상세 데이터 구성
// * texts: 화면에 보여지는 실제 글씨들 (크기, 회전, 색상 조절 가능)
// * units: 눈에 보이지 않는 '투명 클릭 영역' (이 영역을 단위 글씨 바로 위에 올려두시면 됩니다)
const searchObjects = [
  { 
    id: 'fridge', zone: 'lab', name: '시약 냉장고', x: 11, y: 55,
    image: '/images/programs/unit-escape/zoom_fridge.png',
    texts: [
      { text: "시약 냉장고 정보", top: '32%', left: '40%', size: '18px', rotate: '0deg', color: 'text-slate-700 font-bold' },
      { text: "모델명: BIO-REF-X2", top: '40%', left: '32%', size: '16px', rotate: '0deg', color: 'text-slate-800' },
      { text: "일련번호: 2026-SI-001", top: '47%', left: '32%', size: '16px', rotate: '0deg', color: 'text-slate-800' },
      { text: "정격 전류: 2.5 A", top: '54%', left: '32%', size: '16px', rotate: '-1deg', color: 'text-slate-800' },
      { text: "설정 온도: 277 K", top: '61%', left: '32%', size: '16px', rotate: '1deg', color: 'text-slate-800' },
      { text: "현재 내부 온도: 4 ℃", top: '68%', left: '32%', size: '16px', rotate: '0deg', color: 'text-slate-800' },
      { text: "담당자: 김연구원", top: '75%', left: '32%', size: '16px', rotate: '0deg', color: 'text-slate-800' }
    ],
    units: [
      // 단위(A, K, ℃) 글자 위에만 정확히 겹치도록 top, left, width, height를 조절하세요.
      { id: 'A', top: '54%', left: '45.5%', width: '5%', height: '5%' },
      { id: 'K', top: '62%', left: '46.5%', width: '5%', height: '5%' },
      { id: 'degC', top: '68.5%', left: '50%', width: '5%', height: '5%' }
    ]
  },
  { 
    id: 'monitor', zone: 'lab', name: '분석 장비 모니터', x: 69, y: 39,
    image: '/images/programs/unit-escape/zoom_monitor.png',
    texts: [
      { text: "시스템 상태: 정상 작동 중", top: '15%', left: '57%', size: '16px', rotate: '0deg', color: 'text-cyan-400 font-bold' },
      { text: "화면 주사율: 144 Hz", top: '23%', left: '31%', size: '15px', rotate: '0deg', color: 'text-cyan-300' },
      { text: "소비 전력: 450 W (Peak)", top: '31%', left: '31%', size: '15px', rotate: '0deg', color: 'text-cyan-300' },
      { text: "내부 진공도: 101,325 Pa", top: '39%', left: '31%', size: '15px', rotate: '0deg', color: 'text-cyan-300' },
      { text: "최근 동기화: 2026.03.02", top: '59%', left: '31%', size: '13px', rotate: '0deg', color: 'text-cyan-500' },
      { text: "※ 주의\n허가된 연구원만 조작할 것", top: '67%', left: '31%', size: '13px', rotate: '0deg', color: 'text-blue-400 font-bold' }
    ],
    units: [
      { id: 'Hz', top: '23%', left: '47%', width: '6%', height: '6%' },
      { id: 'W', top: '31%', left: '44%', width: '6%', height: '6%' },
      { id: 'Pa', top: '39%', left: '50.5%', width: '6%', height: '6%' }
    ]
  },
  { 
    id: 'reagent', zone: 'lab', name: '시약병 및 전자 저울', x: 55, y: 64,
    image: '/images/programs/unit-escape/zoom_reagent.png',
    texts: [
      { text: "자체 제조 샘플", top: '56%', left: '17%', size: '16px', rotate: '0deg', color: 'text-slate-800 font-black font-bold' },
      { text: "(HCl)", top: '60%', left: '22%', size: '16px', rotate: '0deg', color: 'text-slate-800 font-black font-bold' },
      { text: "물질량: 1.0 mol", top: '65%', left: '17%', size: '15px', rotate: '0deg', color: 'text-slate-800' },
      { text: "제조자: 김연구원", top: '70%', left: '17%', size: '14px', rotate: '0deg', color: 'text-slate-700' },
      { text: "제조일: 26.03.01", top: '75%', left: '17%', size: '14px', rotate: '0deg', color: 'text-slate-700' },
      { text: "0.00", top: '68%', left: '64%', size: '35px', rotate: '-6deg', color: 'text-white font-bold' },
      { text: "최대 측정: 2.0 kg", top: '79.2%', left: '65%', size: '13px', rotate: '-6deg', color: 'text-slate-800' }
    ],
    units: [
      { id: 'mol', top: '65%', left: '26.5%', width: '8%', height: '6%' },
      { id: 'kg', top: '78.5%', left: '75.2%', width: '6%', height: '6%' }
    ]
  },
  { 
    id: 'lantern', zone: 'lab', name: '비상 랜턴', x: 93, y: 37,
    image: '/images/programs/unit-escape/zoom_lantern.png',
    texts: [
      { text: "비상 랜턴 취급 설명서", top: '42%', left: '17.5%', size: '16px', rotate: '-17deg', color: 'text-slate-800 font-bold' },
      { text: "최대 광도: 800 cd", top: '51%', left: '22%', size: '15px', rotate: '-17deg', color: 'text-slate-800' },
      { text: "점멸 주기: 1 s / 회", top: '56%', left: '24%', size: '15px', rotate: '-17deg', color: 'text-slate-800' },
      { text: "※ 주의", top: '72.5%', left: '28%', size: '14px', rotate: '-18deg', color: 'text-red-700' },
      { text: "눈에 직접 비추지 마시오.", top: '73%', left: '30%', size: '14px', rotate: '-18deg', color: 'text-red-700' }
    ],
    units: [
      { id: 'cd', top: '47%', left: '35%', width: '6%', height: '5%' },
      { id: 's', top: '55%', left: '35%', width: '5%', height: '5%' }
    ]
  },
  { 
    id: 'snack', zone: 'office', name: '간식 코너', x: 49, y: 57,
    image: '/images/programs/unit-escape/zoom_snack.png',
    texts: [
      { text: "단 하나로", top: '51%', left: '52%', size: '12px', rotate: '-20deg', color: 'text-slate-800' },
      { text: "1,046 J의", top: '54%', left: '51.5%', size: '16.5px', rotate: '-20deg', color: 'text-slate-800' },
      { text: "에너지를!", top: '59%', left: '53.5%', size: '12px', rotate: '-20deg', color: 'text-slate-800' },
      { text: "총 열량", top: '56%', left: '66%', size: '13px', rotate: '0deg', color: 'text-slate-800' },
      { text: "250", top: '59.5%', left: '68%', size: '17px', rotate: '0deg', color: 'text-slate-800' }
    ],
    units: [
      { id: 'cal', top: '60.5%', left: '72.5%', width: '6%', height: '5%' },
      { id: 'J', top: '53.5%', left: '56%', width: '5%', height: '5%' }
    ]
  },
  { 
    id: 'manual', zone: 'office', name: '비상 안내판', x: 13, y: 22,
    image: '/images/programs/unit-escape/zoom_manual.png',
    texts: [
      { text: "< 대피로 안내 >", top: '60%', left: '40%', size: '24px', rotate: '3deg', color: 'text-slate-800 font-black' },
      { text: "녹색 유도선을 따라 이동하시오.", top: '70%', left: '34%', size: '16px', rotate: '3deg', color: 'text-slate-600' },
      { text: "비상구까지 거리: 10 m", top: '78%', left: '34%', size: '22px', rotate: '2deg', color: 'text-slate-800 font-bold' }
    ],
    units: [
      { id: 'm', top: '81%', left: '63%', width: '5%', height: '5%' }
    ]
  },
  { 
    id: 'stopwatch', zone: 'office', name: '연구 데스크 (스톱워치)', x: 72, y: 72,
    image: '/images/programs/unit-escape/zoom_stopwatch.png',
    texts: [
      { text: "연구 기록지", top: '35%', left: '45%', size: '20px', rotate: '-15deg', color: 'text-slate-800 font-bold' },
      { text: "측정일: 2026.03.02", top: '38%', left: '51%', size: '15px', rotate: '-15deg', color: 'text-slate-500' },
      { text: "피실험자: 이oo(25)", top: '47%', left: '44%', size: '17px', rotate: '-15deg', color: 'text-slate-800' },
      { text: "악력 측정 기준: 450 N", top: '55%', left: '47%', size: '17px', rotate: '-15deg', color: 'text-slate-800' },
      { text: "도달 시간:", top: '64%', left: '50%', size: '17px', rotate: '-15deg', color: 'text-slate-800' },
      { text: "12.5 s", top: '57.5%', left: '20%', size: '23px', rotate: '-19deg', color: 'text-slate-800 font-mono font-bold' }
    ],
    units: [
      { id: 'N', top: '50.5%', left: '68%', width: '5%', height: '5%' },
      { id: 's', top: '56%', left: '27.5%', width: '5%', height: '6%' }
    ]
  }
];

const allUnitIds = ['m', 'kg', 's', 'A', 'K', 'mol', 'cd', 'N', 'J', 'W', 'Pa', 'Hz', 'degC', 'cal'];

export default function StageOne({ onSuccess, notify }: any) {
  const [currentZone, setCurrentZone] = useState<'lab' | 'office'>('lab');
  const [foundUnits, setFoundUnits] = useState<string[]>([]);
  const [activeObject, setActiveObject] = useState<any>(null);
  const [feedback, setFeedback] = useState<{ x: number, y: number, type: 'true' | 'false' } | null>(null);

  // 엑스 표시 2초 후 제거
  useEffect(() => {
    if (feedback && feedback.type === 'false') {
      const timer = setTimeout(() => setFeedback(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  // 클릭 이벤트 처리 (투명 클릭 영역용)
  const handleAreaClick = (e: React.MouseEvent<HTMLDivElement>, unitId: string | null, objUnits: any[]) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    if (unitId) {
      if (!foundUnits.includes(unitId)) {
        setFoundUnits(prev => [...prev, unitId]);
        notify(`[데이터 수집 성공] ${unitId === 'degC' ? '℃' : unitId} 단위를 아카이브에 저장했습니다.`);
      }
      // 동그라미를 투명 클릭 영역(히트박스)의 정중앙에 띄움
      const clickedUnit = objUnits.find(u => u.id === unitId);
      if (clickedUnit) {
        const centerX = parseFloat(clickedUnit.left) + parseFloat(clickedUnit.width) / 2;
        const centerY = parseFloat(clickedUnit.top) + parseFloat(clickedUnit.height) / 2;
        setFeedback({ x: centerX, y: centerY, type: 'true' });
      }
    } else {
      // 단위가 아닌 빈 공간이나 숫자 등을 눌렀을 때 엑스 표시
      setFeedback({ x, y, type: 'false' });
      notify(`[오류] 해당 부분에는 단위 데이터가 없습니다. 정확한 단위를 클릭하세요.`, true);
    }
  };

  const isAllCollected = allUnitIds.every(id => foundUnits.includes(id));

  return (
    <div className="flex-1 flex flex-col gap-4 overflow-hidden relative">
      <div className="mb-2">
        <h2 className="text-2xl font-bold text-blue-400">단계 1: 현장 조사</h2>
        <p className="text-slate-400 mt-1 text-sm">"연구소의 물체 속에 숨겨진 단위들을 찾아보세요."</p>
      </div>

      <div className="w-full aspect-[16/9] relative bg-black rounded-2xl border-2 border-slate-800 overflow-hidden shadow-2xl transition-all">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentZone}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0"
          >
            <img 
              src={`/images/programs/unit-escape/${currentZone === 'lab' ? 'bg_lab_zone.png' : 'bg_office_zone.png'}`} 
              className="w-full h-full object-cover" alt="background"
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
              className="absolute inset-0 bg-black/95 z-30 flex items-center justify-center p-2"
            >
              <div className="bg-slate-900 rounded-2xl border-2 border-blue-500 max-w-[95%] w-full relative overflow-hidden shadow-[0_0_60px_rgba(59,130,246,0.3)] aspect-[16/9]">
                <div className="absolute top-0 left-0 right-0 h-10 bg-slate-800 border-b border-slate-700 flex items-center px-4 z-50">
                  <span className="text-blue-300 font-bold text-sm">확대 중: {activeObject.name}</span>
                  <button onClick={() => setActiveObject(null)} className="ml-auto text-slate-400 text-3xl hover:text-white">×</button>
                </div>
                
                {/* 전체 이미지 영역 클릭 시 오답(엑스) 처리 */}
                <div className="relative w-full h-full pt-10 cursor-crosshair" onClick={(e) => handleAreaClick(e, null, activeObject.units)}>
                  <img src={activeObject.image} className="w-full h-full object-contain pointer-events-none" alt="zoom" />
                  
                  {/* 시각적 텍스트 렌더링 (단위 포함 전체 글씨) - 마우스 이벤트 무시 */}
                  {activeObject.texts.map((t: any, idx: number) => (
                    <span 
                      key={idx} 
                      className={`absolute pointer-events-none whitespace-pre-wrap ${t.color}`} 
                      style={{ 
                        top: t.top, left: t.left, 
                        fontSize: t.size, 
                        transform: `rotate(${t.rotate})` 
                      }}
                    >
                      {t.text}
                    </span>
                  ))}

                  {/* 정답을 맞추기 위한 투명 클릭 영역 (히트박스) */}
                  {activeObject.units.map((u: any) => (
                    <div
                      key={u.id}
                      onClick={(e) => { e.stopPropagation(); handleAreaClick(e, u.id, activeObject.units); }}
                      className="absolute cursor-pointer transition-colors"
                      style={{ top: u.top, left: u.left, width: u.width, height: u.height }}
                    />
                  ))}

                  {/* 클릭 피드백 (동그라미 또는 엑스) */}
                  <AnimatePresence>
                    {feedback && (
                      <motion.img
                        key={feedback.type + feedback.x + feedback.y}
                        initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }}
                        src={`/images/programs/unit-escape/${feedback.type}.png`}
                        className="absolute w-10 h-10 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none z-40"
                        style={{ left: `${feedback.x}%`, top: `${feedback.y}%` }}
                      />
                    )}
                  </AnimatePresence>
                  
                  {/* 이미 수집 완료된 단위에는 항상 동그라미 표시 유지 */}
                  {activeObject.units.filter((u:any) => foundUnits.includes(u.id)).map((u:any) => {
                     const centerX = parseFloat(u.left) + parseFloat(u.width) / 2;
                     const centerY = parseFloat(u.top) + parseFloat(u.height) / 2;
                     return (
                      <img 
                        key={'found-'+u.id}
                        src="/images/programs/unit-escape/true.png" 
                        className="absolute w-10 h-10 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none z-30 opacity-80"
                        style={{ left: `${centerX}%`, top: `${centerY}%` }}
                        alt="수집됨"
                      />
                     )
                  })}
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
        
        <div className="flex flex-wrap gap-2 min-h-[50px] items-center bg-black/30 p-2 rounded-xl border border-slate-800 shadow-inner">
          {foundUnits.length === 0 ? (
            <span className="text-slate-600 text-sm animate-pulse w-full text-center">확대 화면에서 단위를 클릭하여 수집하세요.</span>
          ) : (
            foundUnits.map(id => (
              <motion.div 
                key={id} 
                initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                className="px-4 py-2 rounded-lg border bg-blue-500/20 border-blue-400 text-blue-100 font-bold text-sm shadow-[0_0_10px_rgba(96,165,250,0.3)]"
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