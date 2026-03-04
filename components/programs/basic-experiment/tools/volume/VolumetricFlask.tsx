"use client";

import React, { useState, useEffect } from 'react';

export default function VolumeTool() {
  const [eyeY, setEyeY] = useState(150); // 눈의 높이 (100 ~ 200, 150이 정답)
  const [answer, setAnswer] = useState("");
  const [showFeedback, setShowFeedback] = useState(false);

  const TARGET_VOLUME = 50.0;
  const CORRECT_Y = 150; // 정답 눈높이

  // 눈 높이에 따른 메니스커스(수면)의 굴곡 정도 계산
  const offset = (eyeY - CORRECT_Y) / 5; 

  return (
    <div className="flex flex-col items-center w-full h-full p-4">
      <h2 className="text-xl font-bold mb-2">미션. 용액의 부피를 맞춰라.</h2>
      <p className="text-sm text-slate-500 mb-6">매스실린더를 보는 눈의 위치를 변화시켜 올바른 위치에서 눈금을 읽어보세요.</p>

      <div className="flex items-center justify-around w-full flex-grow">
        {/* 1. 매스실린더 본체 (SVG) */}
        <div className="relative w-32 h-64 bg-slate-200 rounded-b-lg border-x-4 border-b-4 border-slate-400">
          {/* 액체 */}
          <div 
            className="absolute bottom-0 w-full bg-blue-400 opacity-60 transition-all"
            style={{ height: '150px' }}
          >
            {/* 메니스커스 (굴곡진 수면) */}
            <svg className="absolute -top-3 left-0 w-full h-6">
              <ellipse 
                cx="60" cy="12" rx="60" ry={Math.abs(offset)} 
                fill="rgb(96 165 250)" 
                className="transition-all"
              />
            </svg>
          </div>
          {/* 눈금 (간략화) */}
          <div className="absolute inset-0 flex flex-col-reverse justify-between py-4 px-2 pointer-events-none">
            {[10, 20, 30, 40, 50, 60].map(v => (
              <div key={v} className="flex items-center">
                <div className="w-4 h-0.5 bg-slate-600"></div>
                <span className="text-[10px] ml-1">{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 2. 눈 위치 조절 트랙 (굴곡진 범위) */}
        <div className="relative h-64 w-20 flex items-center justify-center">
          <svg className="absolute h-full w-full">
            <path d="M 40 20 Q 80 130 40 240" fill="none" stroke="#cbd5e1" strokeWidth="4" />
          </svg>
          <input 
            type="range" min="80" max="220" value={eyeY}
            onChange={(e) => setEyeY(Number(e.target.value))}
            className="absolute h-full appearance-none bg-transparent cursor-pointer orientation-vertical"
            style={{ WebkitAppearance: 'slider-vertical' } as any}
          />
          <div 
            className="absolute text-3xl transition-all pointer-events-none"
            style={{ top: `${eyeY - 110}px`, left: '10px', transform: `rotate(${(eyeY - 150) / 2}deg)` }}
          >
            👁️
          </div>
        </div>

        {/* 3. 확대된 시점 화면 */}
        <div className="w-48 h-48 border-4 border-blue-200 rounded-full bg-white flex flex-col items-center justify-center overflow-hidden shadow-inner">
          <div className="text-xs font-bold text-slate-400 mb-2">현 시점 확대</div>
          <svg width="100" height="100">
            {/* 가이드 라인 */}
            <line x1="0" y1="50" x2="100" y2="50" stroke="red" strokeDasharray="4" />
            {/* 확대된 메니스커스 */}
            <path 
              d={`M 10 50 Q 50 ${50 + offset} 90 50`} 
              stroke="blue" strokeWidth="3" fill="none" 
            />
          </svg>
        </div>
      </div>

      {/* 정답 입력 영역 */}
      <div className="mt-8 flex gap-2">
        <input 
          type="number" step="0.1" value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="눈금을 읽어주세요"
          className="border-2 border-slate-300 rounded px-4 py-2 w-40 focus:border-blue-500 outline-none"
        />
        <button 
          onClick={() => { if(Number(answer) === 50.0 && eyeY === 150) setShowFeedback(true); else alert("다시 확인해보세요! 눈높이가 맞는지, 가장 오목한 곳을 읽었는지 확인하세요."); }}
          className="bg-blue-600 text-white px-6 py-2 rounded font-bold hover:bg-blue-700"
        >
          확인
        </button>
      </div>

      {/* 피드백 미니창 (모달) */}
      {showFeedback && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50 p-6">
          <div className="bg-white p-8 rounded-2xl max-w-md shadow-2xl animate-pop-in">
            <h3 className="text-2xl font-bold text-blue-600 mb-4">🎉 정답입니다!</h3>
            <p className="font-bold mb-2">매스실린더 사용법 요약:</p>
            <ol className="text-sm text-slate-600 space-y-2 text-left list-decimal pl-4">
              <li>매스실린더를 기울여 측정하고자 하는 액체를 붓는다.</li>
              <li>액체를 담은 매스실린더를 평평한 곳에 두고 눈높이를 액체 면과 맞춘다.</li>
              <li>액체 표면의 굴곡진 부분 중 가장 낮은 부분의 중앙선을 기준으로 눈금을 읽는다.</li>
            </ol>
            <button 
              onClick={() => setShowFeedback(false)}
              className="mt-6 w-full bg-slate-800 text-white py-2 rounded-lg"
            >
              닫기
            </button>
            </div>
          </div>
      )}
    </div>
  );
}