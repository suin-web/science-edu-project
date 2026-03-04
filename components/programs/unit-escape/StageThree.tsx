"use client";

import React, { useState, useEffect } from 'react';

// 복수 정답 및 순서 무관 정답 처리를 위한 미션 데이터
// * finalUnit: 복구 덱에 표시될 최종 실제 단위 문자열을 추가했습니다.
const missions = [
  { 
    target: "속력", 
    formula: "이동 거리 / 걸린 시간", 
    answers: [["m", "/", "s"], ["(", "m", "/", "s", ")"]],
    finalUnit: "m/s"
  },
  { 
    target: "부피", 
    formula: "가로 × 세로 × 높이", 
    answers: [["m", "×", "m", "×", "m"], ["(", "m", "×", "m", "×", "m", ")"]],
    finalUnit: "m³"
  },
  { 
    target: "밀도", 
    formula: "질량 / 부피", 
    answers: [["kg", "/", "(", "m", "×", "m", "×", "m", ")"]],
    finalUnit: "kg/m³"
  },
  { 
    target: "농도", 
    formula: "(용질 질량 / 용액 질량) × 100", 
    answers: [["%"], ["(", "kg", "/", "kg", ")", "×", "%"], ["kg", "/", "kg", "×", "%"]],
    finalUnit: "%"
  },
  { 
    target: "전하량", 
    formula: "전류 × 시간",
    answers: [["A", "×", "s"], ["s", "×", "A"], ["A","s"]],
    finalUnit: "As"
  }
];

// 수집된 단위의 구조를 정의합니다.
interface CollectedUnit {
  target: string;
  inputFormula: string;
  finalUnit: string;
  isSame: boolean;
}

export default function StageThree({ onSuccess, notify, message, isError, shake }: any) {
  const [index, setIndex] = useState(0);
  const [formula, setFormula] = useState<string[]>([]);
  const [collectedUnits, setCollectedUnits] = useState<CollectedUnit[]>([]);
  const [isFinished, setIsFinished] = useState(false);

  const current = missions[index];

  const handleAdd = (val: string) => {
    if (formula.length < 9) { // 최대 길이 제한
      setFormula([...formula, val]);
    }
  };

  // 입력 내용 하나 지우기 로직
  const handleDelete = () => {
    setFormula((prev) => prev.slice(0, -1));
  };

  // 정답 확인 버튼 로직
  const checkAnswer = () => {
    if (formula.length === 0) return;

    // 현재 미션의 가능한 모든 정답 리스트와 비교
    const isCorrect = current.answers.some(ans => 
      JSON.stringify(ans) === JSON.stringify(formula)
    );

    if (isCorrect) {
      notify(`[승인] ${current.target}의 단위를 정확히 복구했습니다!`);
      
      const userInput = formula.join("");
      const isSame = userInput === current.finalUnit;

      // 수집 덱에 추가 (이미 있으면 추가 안 함)
      if (!collectedUnits.find(u => u.target === current.target)) {
        setCollectedUnits([...collectedUnits, {
          target: current.target,
          inputFormula: userInput,
          finalUnit: current.finalUnit,
          isSame: isSame
        }]);
      }

      setTimeout(() => {
        if (index < missions.length - 1) {
          setIndex(index + 1);
          setFormula([]);
          notify(`${missions[index + 1].target}의 단위를 조립하세요.`);
        } else {
          setIsFinished(true);
          notify("모든 유도 단위 복구 완료! 복구된 단위들을 시스템으로 전송하세요.");
        }
      }, 1000);
    } else {
      notify(`[오류] 조합이 틀렸습니다. 다시 시도해 보세요.`, true);
      setFormula([]);
    }
  };

  return (
    <div className="flex-1 flex gap-6 overflow-hidden">
      {/* 왼쪽: 메인 작업 구역 */}
      <div className="flex-[3] flex flex-col">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-emerald-400">단계 3: 유도 단위 연산실</h2>
          <p className="text-slate-400 mt-1 text-sm">"기본 단위를 조합하여 연구소의 동력(유도 단위)을 만드세요."</p>
        </div>

        {/* 목표 물리량 카드 */}
        <div className="bg-slate-900 p-5 rounded-2xl border-2 border-slate-700 mb-6 text-center shadow-lg">
          <p className="text-slate-500 mb-1 text-xs uppercase tracking-widest">분석 목표</p>
          <h3 className="text-3xl font-black text-white mb-2">{current.target}</h3>
          <p className="text-emerald-400 font-bold text-sm">공식: {current.formula}</p>
        </div>

        {/* 조립 현황창 */}
        <div className="flex justify-center gap-2 mb-6 h-16 items-center bg-black/30 rounded-xl border border-slate-800 shadow-inner px-4 overflow-x-auto">
          {formula.length === 0 ? (
            <span className="text-slate-600 text-sm animate-pulse">버튼을 클릭하여 단위를 조립하세요</span>
          ) : (
            formula.map((v, i) => (
              <span key={i} className="text-xl font-bold text-white px-3 py-1 bg-slate-800 rounded-lg border border-emerald-500 shadow-sm">
                {v}
              </span>
            ))
          )}
        </div>

        {/* 버튼 그리드 (* 대신 × 사용) */}
        <div className="grid grid-cols-5 gap-2 mb-4">
          {['m', 'kg', 's', 'A', 'K', '%', '/', '×', '(', ')'].map((item) => (
            <button
              key={item}
              onClick={() => handleAdd(item)}
              className="h-14 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-lg font-bold rounded-xl transition-all active:scale-95 shadow-sm"
            >
              {item}
            </button>
          ))}
        </div>

        {/* 제어 버튼 */}
        <div className="flex gap-2 mb-6">
          <button 
            onClick={handleDelete}
            className="flex-1 h-12 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 font-bold rounded-xl text-sm transition-all"
          >
            지우기
          </button>
          <button 
            onClick={() => setFormula([])}
            className="flex-1 h-12 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 font-bold rounded-xl text-sm transition-all"
          >
            초기화
          </button>
          <button 
            onClick={checkAnswer}
            className="flex-[2] h-12 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-lg shadow-lg shadow-emerald-900/20 transition-all active:scale-95"
          >
            정답 확인
          </button>
        </div>

        {/* 시스템 메시지 */}
        <div className={`p-4 border-l-4 text-base min-h-[60px] flex items-center transition-all whitespace-pre-wrap rounded-r-lg ${
          isError ? 'bg-red-900/30 border-red-500 text-red-200' : 'bg-emerald-900/20 border-emerald-500 text-emerald-200'
        } ${shake ? 'animate-bounce' : ''}`}>
          {`> ${message}`}
        </div>

        {/* 다음 단계 버튼 */}
        {isFinished && (
          <button 
            onClick={onSuccess}
            className="mt-4 py-4 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white rounded-xl font-black text-xl animate-pulse shadow-xl shadow-blue-900/50"
          >
            시스템으로 전송 →
          </button>
        )}
      </div>

      {/* 오른쪽: 수집 덱 (Inventory) */}
      <div className="flex-1 bg-slate-900/50 rounded-2xl border border-slate-800 p-4 flex flex-col min-w-[200px] shadow-inner">
        <h3 className="text-sm font-mono text-emerald-500 uppercase mb-4 tracking-tighter text-center border-b border-emerald-900 pb-2">복구된 유도 단위</h3>
        <div className="flex flex-col gap-2 overflow-y-auto pr-1">
          {collectedUnits.map((item, idx) => (
            <div key={idx} className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-sm text-emerald-300 font-bold animate-fade-in break-all shadow-sm">
              <span className="text-white block mb-1 border-b border-emerald-500/20 pb-1">{item.target}:</span>
              
              {/* 입력식과 실제 단위가 같으면 실제 단위만, 다르면 전개 과정 출력 */}
              {item.isSame ? (
                <div className="text-emerald-400 text-base">{item.finalUnit}</div>
              ) : (
                <div className="flex flex-col gap-0.5 mt-1">
                  <span className="text-slate-400 text-xs font-mono">{item.inputFormula}</span>
                  <span className="text-emerald-400 text-base">={item.finalUnit}</span>
                </div>
              )}
            </div>
          ))}
          {collectedUnits.length === 0 && <span className="text-slate-700 text-sm text-center mt-4">수집된 데이터 없음</span>}
        </div>
      </div>
    </div>
  );
}