"use client";

import React, { useState } from 'react';

// 단계 4 미션 데이터: 접두어 변환 및 표기법
const missions = [
  {
    id: 1,
    question: "1 km는 몇 mm일까요?",
    options: ["1,000 mm", "100,000 mm", "1,000,000 mm", "10,000,000 mm"],
    answer: "1,000,000 mm",
    hint: "1 km = 1,000 m\n1 m = 100 cm\n1 cm = 10 mm",
    type: "choice"
  },
  {
    id: 2,
    question: "7,200 As의 전하량은\n몇 Ah의 배터리 용량과 같을까요?",
    options: ["1 Ah", "2 Ah", "3.6 Ah", "7.2 Ah"],
    answer: "2 Ah",
    hint: "1 h = 3,600 s",
    note: "💡 지식 정보\n  과학적 표준(SI)은 전류와 초를 곱한 전하량(As)인 'C(쿨롱)'을 사용하지만,\n  실생활 배터리 표기에는 'Ah'를 자주 사용합니다.",
    type: "choice"
  },
  {
    id: 3,
    question: "질량 '5 킬로그램'의\n올바른 SI 단위 표기법은?",
    options: ["5 KG", "5kg", "5 kg", "5Kg"],
    answer: "5 kg",
    hint: "SI 단위에서 'k(킬로)'는 소문자이며,\n숫자와 단위 사이에는 한 칸을 띄우는 것이 원칙입니다.",
    type: "choice"
  }
];

export default function StageFour({ onSuccess, notify, message, isError, shake }: any) {
  const [index, setIndex] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  const current = missions[index];

  const handleChoice = (choice: string) => {
    setShowHint(false); // 다음 문제로 넘어가기 전 힌트 닫기

    if (choice === current.answer) {
      notify(`[승인] 정확한 값을 입력했습니다.`);
      
      setTimeout(() => {
        if (index < missions.length - 1) {
          setIndex(index + 1);
          notify(`다음 보정 작업을 시작합니다.`);
        } else {
          setIsFinished(true);
          notify(`모든 시스템 보정이 완료되었습니다!`);
        }
      }, 1500);
    } else {
      notify(`[오류] 다시 생각해보세요`, true);
    }
  };

  return (
    <div className="flex-1 flex flex-col max-w-2xl mx-auto w-full">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-blue-400">단계 4: 시스템 정밀 제어</h2>
        <p className="text-slate-400 mt-1 text-sm">"복구된 표준을 장치에 적용하기 위해 미세 오차를 교정하세요."</p>
      </div>

      {/* 문제 카드 */}
      <div className="bg-slate-900 p-8 rounded-3xl border-2 border-slate-700 shadow-xl relative overflow-hidden min-h-[200px] flex flex-col justify-center">
        <p className="text-white text-xl font-bold mb-8 text-center leading-relaxed whitespace-pre-wrap">
          {current.question}
        </p>

        {/* 선택지 버튼 */}
        <div className="grid grid-cols-2 gap-4">
          {current.options.map((opt) => (
            <button
              key={opt}
              onClick={() => handleChoice(opt)}
              className="py-4 bg-slate-800 hover:bg-blue-900/40 border border-slate-700 hover:border-blue-500 rounded-xl font-bold transition-all active:scale-95"
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* 추가 지식 노트 (2번 문제 전용) */}
      {current.note && !showHint && (
        <div className="mt-4 p-4 bg-blue-900/20 border border-blue-500/30 rounded-xl text-blue-300 text-sm leading-relaxed animate-fade-in whitespace-pre-wrap"> {/* <- 여기에 추가 */}
          {current.note}
        </div>
      )}

      {/* 힌트 및 제어 영역 */}
      <div className="mt-6 flex flex-col gap-4">
        <div className="flex gap-2">
          <button 
            onClick={() => setShowHint(!showHint)}
            className="flex-1 py-3 bg-slate-800 text-slate-400 rounded-xl text-sm font-bold hover:text-white transition-colors border border-slate-700"
          >
            {showHint ? "힌트 닫기" : "도움말(Hint) 보기"}
          </button>
        </div>

        {showHint && (
          <div className="p-4 bg-yellow-900/20 border border-yellow-600/50 rounded-xl text-yellow-200 text-sm whitespace-pre-wrap animate-fade-in">
            {current.hint}
          </div>
        )}

        {/* 시스템 알림 창 */}
        <div className={`p-4 border-l-4 text-base min-h-[60px] flex items-center transition-all whitespace-pre-wrap ${
          isError ? 'bg-red-900/30 border-red-500 text-red-200' : 'bg-blue-900/20 border-blue-500 text-blue-200'
        } ${shake ? 'animate-bounce' : ''}`}>
          {`> ${message}`}
        </div>

        {/* 탈출 버튼 (모든 문제 완료 시) */}
        {isFinished && (
          <button 
            onClick={onSuccess}
            className="py-5 bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white rounded-2xl font-black text-2xl animate-pulse shadow-2xl transition-all transform hover:scale-105"
          >
            연구소 정상화 →
          </button>
        )}
      </div>
    </div>
  );
}