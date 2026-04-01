"use client";

import React, { useState, useEffect } from 'react';

const unitFeedback: { [key: string]: string } = {
  'm': "길이의 단위로 올바른 기본 단위입니다.",
  'kg': "질량의 단위로 올바른 기본 단위입니다.",
  's': "시간의 단위로 올바른 기본 단위입니다.",
  'A': "전류의 단위로 올바른 기본 단위입니다.",
  'K': "온도의 단위로 올바른 기본 단위입니다.",
  'mol': "물질량의 단위로 올바른 기본 단위입니다.",
  'cd': "광도의 단위로 올바른 기본 단위입니다.",
  'N': "힘의 단위인 유도 단위입니다.",
  'J': "에너지와 일의 단위인 유도 단위입니다.",
  'Pa': "압력의 단위인 유도 단위입니다.",
  'W': "일률의 단위인 유도 단위입니다.",
  'Hz': "진동수의 단위인 유도 단위입니다.",
  '°C': "표준 기본 단위는 K(켈빈)입니다.",
  'cal': "열량의 단위로 쓰이지만, 표준 에너지 단위는 아닙니다."
};

interface StageTwoProps {
  onSuccess: () => void;
  notify: (m: string, e?: boolean) => void;
  message: string;
  isError: boolean;
  shake: boolean;
}

export default function StageTwo({ onSuccess, notify, message, isError, shake }: StageTwoProps) {
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [shuffledOptions, setShuffledOptions] = useState<string[]>([]);
  const baseUnits = ['m', 'kg', 's', 'A', 'K', 'mol', 'cd'];

  useEffect(() => {
    const options = Object.keys(unitFeedback).sort(() => Math.random() - 0.5);
    setShuffledOptions(options);
  }, []);

  const handleClick = (unit: string) => {
    if (selectedUnits.includes(unit)) {
      setSelectedUnits(selectedUnits.filter(u => u !== unit));
      notify(`[알림] ${unit} 선택 취소.`);
      return;
    }

    const isBase = baseUnits.includes(unit);
    const feedback = unitFeedback[unit];

    if (isBase) {
      const next = [...selectedUnits, unit];
      setSelectedUnits(next);
      
      if (next.length === 7) {
        notify(`[승인] '${unit}'은(는) ${feedback}\n모든 기본 단위를 찾았습니다! 아래 이동 버튼을 누르세요.`);
      } else {
        notify(`[승인] '${unit}'은(는) ${feedback}`);
      }
    } else {
      notify(`[오류] '${unit}'은(는) ${feedback}`, true);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto pr-3 pb-4">
      {/* 1. 상단 제목 및 소제목 안내 (고정) */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-blue-300">단계 2: 기본 단위 찾기</h2>
        <p className="text-slate-400 mt-2 text-lg">"7가지 기본 단위를 모두 클릭하세요."</p>
      </div>
      
      {/* 2. 발견한 기본 단위 진행 바 */}
      <div className="mb-6 p-5 bg-slate-900/80 rounded-xl border-2 border-slate-700 shadow-inner">
        <div className="flex justify-between text-blue-400 mb-3 font-bold">
          <span className="text-lg">발견한 기본 단위:</span>
          <span className="text-lg">{selectedUnits.length} / 7</span>
        </div>
        <div className="flex gap-3">
          {[...Array(7)].map((_, i) => (
            <div 
              key={i} 
              className={`h-4 flex-1 rounded-full transition-all duration-500 ${
                i < selectedUnits.length ? 'bg-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.9)]' : 'bg-slate-800'
              }`} 
            />
          ))}
        </div>
      </div>

      {/* 3. 카드 그리드 */}
      <div className="grid grid-cols-4 md:grid-cols-7 gap-4 mb-6">
        {shuffledOptions.map((unit) => (
          <button 
            key={unit} 
            onClick={() => handleClick(unit)} 
            className={`h-24 rounded-xl border-2 transition-all flex items-center justify-center text-2xl font-bold ${
              selectedUnits.includes(unit) 
              ? 'bg-blue-500 border-blue-300 text-white shadow-lg scale-105' 
              : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-blue-500 hover:text-blue-300'
            }`}
          >
            {unit}
          </button>
        ))}
      </div>

      {/* 4. 시스템 메시지 창 (버튼 아래 배치) */}
      <div className={`mb-6 p-4 border-l-4 text-lg min-h-[80px] flex items-center transition-all duration-300 whitespace-pre-wrap ${
        isError ? 'bg-red-900/30 border-red-500 text-red-200' : 'bg-blue-900/20 border-blue-500 text-blue-200'
      } ${shake ? 'animate-bounce' : ''}`}>
        {`> ${message}`}
      </div>

      {/* 다음 단계 이동 버튼 */}
      {selectedUnits.length === 7 && (
        <button 
          onClick={onSuccess} 
          className="mt-auto py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xl shadow-lg animate-pulse transition-colors"
        >
          시스템으로 전송 →
        </button>
      )}
    </div>
  );
}