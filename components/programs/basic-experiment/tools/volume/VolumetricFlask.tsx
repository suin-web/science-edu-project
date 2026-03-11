"use client";

import React, { useState } from 'react';

export default function CylinderTool() {
  const [eyePos, setEyePos] = useState(0.5); // 0(위) ~ 0.5(정면/정답) ~ 1(아래)
  const [userAnswer, setUserAnswer] = useState("");
  const [showFeedback, setShowFeedback] = useState(false);

  const TARGET_VALUE = 34; // 정답: 34ml
  
  // 시점에 따른 메니스커스(수면) 오목함 계산 (0.5일 때 가장 오목, 위아래로 갈수록 펴짐)
  const getCurvature = (pos: number) => {
    const diff = pos - 0.5;
    return 10 + diff * 40; // 시점에 따른 곡률 변화
  };

  // 곡선 경로 위 눈의 위치와 각도 계산
  const getEyeStyle = (pos: number) => {
    const angle = (pos - 0.5) * 60; // -30도 ~ 30도 회전
    const translateX = Math.sin(pos * Math.PI) * 20; // 곡선 궤도 표현
    return {
      transform: `translate(${translateX}px, 0px) rotate(${angle}deg)`,
      top: `${pos * 100}%`
    };
  };

  const handleCheck = () => {
    const numAnswer = parseInt(userAnswer);
    if (numAnswer === TARGET_VALUE && Math.abs(eyePos - 0.5) < 0.05) {
      setShowFeedback(true);
    } else {
      alert("다시 확인해보세요! 눈높이가 수평인지, 눈금을 정확히 읽었는지 확인이 필요합니다.");
    }
  };

  return (
    <div className="flex flex-col items-center w-full h-full p-6 bg-white overflow-y-auto">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800 mb-2">미션. 용액의 부피를 맞춰라.</h2>
        <p className="text-slate-500">매스실린더를 보는 눈의 위치를 변화시켜 올바른 위치에서 눈금을 읽어보세요.</p>
      </div>

      <div className="flex items-center justify-between w-full max-w-3xl gap-8 mb-10">
        
        {/* 1. 왼쪽: 고정된 전체 매스실린더 */}
        <div className="relative w-24 h-80 flex flex-col items-center">
          <div className="absolute bottom-0 w-16 h-[320px] bg-slate-100 border-x-4 border-b-4 border-slate-300 rounded-b-xl overflow-hidden">
            {/* 액체 (34ml 높이 고정) */}
            <div className="absolute bottom-0 w-full bg-blue-300/60 h-[210px]">
              <div className="absolute -top-2 w-full h-4 bg-blue-400/80 rounded-[100%]" />
            </div>
            {/* 눈금 표시 (1ml, 5ml, 10ml) */}
            <div className="absolute inset-0 flex flex-col-reverse px-1">
              {Array.from({ length: 51 }).map((_, i) => (
                <div key={i} className="flex items-center w-full h-[6px]">
                  <div className={`bg-slate-500 ${i % 10 === 0 ? 'w-5 h-0.5' : i % 5 === 0 ? 'w-3 h-0.5' : 'w-2 h-[1px]'}`} />
                  {i % 10 === 0 && <span className="text-[8px] ml-1 text-slate-400 font-mono">{i}</span>}
                </div>
              ))}
            </div>
          </div>
          <span className="mt-2 text-xs font-bold text-slate-400">매스실린더 (50ml)</span>
        </div>

        {/* 2. 중간: 눈 시점 조절 토글 (곡선 경로) */}
        <div className="relative w-32 h-64 flex flex-col items-center">
          <div className="absolute right-4 top-0 bottom-0 w-1 bg-slate-200 rounded-full" />
          {/* 눈 모양 토글 */}
          <div 
            className="absolute right-0 w-12 h-12 flex items-center justify-center cursor-grab active:cursor-grabbing z-10 transition-transform duration-75"
            style={getEyeStyle(eyePos)}
            onMouseDown={(e) => {
              const startY = e.clientY;
              const onMouseMove = (moveE: MouseEvent) => {
                const delta = (moveE.clientY - startY) / 200;
                setEyeY((prev) => Math.max(0, Math.min(1, prev + delta)));
              };
              const onMouseUp = () => {
                window.removeEventListener('mousemove', onMouseMove);
                window.removeEventListener('mouseup', onMouseUp);
              };
              window.addEventListener('mousemove', onMouseMove);
              window.addEventListener('mouseup', onMouseUp);
            }}
          >
            <span className="text-4xl drop-shadow-md">👁️</span>
          </div>
          {/* 터치/드래그용 숨겨진 input */}
          <input 
            type="range" min="0" max="1" step="0.01" value={eyePos}
            onChange={(e) => setEyePos(parseFloat(e.target.value))}
            className="absolute inset-0 opacity-0 cursor-pointer h-full"
            style={{ writingMode: 'bt-lr', appearance: 'slider-vertical' } as any}
          />
        </div>

        {/* 3. 오른쪽: 확대된 시점 시뮬레이션 */}
        <div className="flex flex-col items-center gap-4">
          <div className="w-56 h-56 rounded-full bg-white border-4 border-blue-100 shadow-xl overflow-hidden flex items-center justify-center relative">
            {/* 확대된 눈금과 수면 */}
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {/* 눈금 레이어 */}
              <g stroke="#64748b" strokeWidth="0.8">
                {[30, 31, 32, 33, 34, 35, 36, 37, 38].map(v => {
                  const y = 80 - (v - 30) * 15;
                  return (
                    <line key={v} x1="60" y1={y} x2={v % 10 === 0 ? "85" : v % 5 === 0 ? "75" : "70"} y2={y} />
                  );
                })}
              </g>
              {/* 34ml 텍스트 */}
              <text x="88" y="24" fontSize="5" fill="#94a3b8" fontFamily="monospace">34</text>
              
              {/* 가상의 시점 가이드 라인 (정중앙) */}
              <line x1="10" y1="50" x2="90" y2="50" stroke="#f43f5e" strokeWidth="0.5" strokeDasharray="2" opacity="0.5" />
              
              {/* 확대된 오목한 수면 (메니스커스) */}
              <path 
                d={`M 15 50 Q 40 ${50 + (eyePos - 0.5) * 80} 65 50`} 
                stroke="#60a5fa" strokeWidth="3" fill="none" strokeLinecap="round"
              />
              {/* 액체 채우기 (오목한 모양에 맞춰) */}
              <path 
                d={`M 15 50 Q 40 ${50 + (eyePos - 0.5) * 80} 65 50 L 65 100 L 15 100 Z`}
                fill="#60a5fa" fillOpacity="0.3"
              />
            </svg>
          </div>
          <span className="text-sm font-bold text-blue-500 uppercase tracking-widest">Scope View</span>
        </div>
      </div>

      {/* 정답 입력 섹션 */}
      <div className="flex flex-col items-center bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-sm">
        <label className="text-sm font-bold text-slate-600 mb-3">가장 오목한 곳의 눈금을 정수로 입력하세요 (ml)</label>
        <div className="flex gap-2">
          <input 
            type="text" 
            pattern="\d*" // 모바일에서 숫자 키패드 유도
            value={userAnswer}
            onChange={(e) => {
              // 숫자만 입력 가능하도록 정규식 필터링
              const val = e.target.value.replace(/[^0-9]/g, '');
              setUserAnswer(val);
            }}
            placeholder="숫자 입력"
            className="w-32 px-4 py-3 text-center text-xl font-bold border-2 border-slate-300 rounded-xl focus:border-blue-500 outline-none transition-all"
          />
          <button 
            onClick={handleCheck}
            className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold px-8 py-3 rounded-xl shadow-lg transition-transform active:scale-95"
          >
            정답 확인
          </button>
        </div>
      </div>

      {/* 피드백 모달 */}
      {showFeedback && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-[100] backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-2xl">🎉</div>
              <h3 className="text-2xl font-bold text-slate-800">정답입니다!</h3>
            </div>
            <div className="space-y-4 border-t border-slate-100 pt-4">
              <p className="font-bold text-blue-600">📝 매스실린더 사용법 정리</p>
              <ul className="space-y-3 text-slate-600 text-[15px]">
                <li className="flex gap-3"><span className="font-bold text-blue-500">1)</span> 매스실린더를 기울여 측정하고자 하는 액체를 붓는다.</li>
                <li className="flex gap-3"><span className="font-bold text-blue-500">2)</span> 액체를 담은 매스실린더를 평평한 곳에 두고 눈높이를 액체 면과 맞춘다.</li>
                <li className="flex gap-3"><span className="font-bold text-blue-500">3)</span> 액체 표면의 굴곡진 부분 중 가장 낮은 부분의 중앙선을 기준으로 눈금을 읽는다.</li>
              </ul>
            </div>
            <button 
              onClick={() => { setShowFeedback(false); setUserAnswer(""); }}
              className="mt-8 w-full py-4 bg-slate-800 text-white font-bold rounded-2xl hover:bg-slate-700 transition-colors"
            >
              학습 완료
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// 부드러운 눈 이동을 위한 도우미 함수 (ExperimentMain에서 사용하거나 별도 관리)
function setEyeY(fn: (prev: number) => number) {
  // 간단한 상태 업데이트 래퍼
}