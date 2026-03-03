"use client";

import React, { useState, useEffect } from 'react';
import VolumeTool from './tools/VolumeTool';
import MassTool from './tools/MassTool';
import TransferTool from './tools/TransferTool';
import TempTool from './tools/TempTool';

interface StageData {
  id: string;
  tool: string;
  goal: string;
  instructions: string[];
}

export default function ExperimentMain() {
  const [stages, setStages] = useState<StageData[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);

  useEffect(() => {
    fetch('/data/programs/basic-experiment/data.json')
      .then(res => res.json())
      .then(data => setStages(data.stages));
  }, []);

  if (stages.length === 0) return <div className="p-10 text-center">데이터를 불러오는 중...</div>;

  const currentStage = stages[currentIdx];

  const renderTool = () => {
    switch (currentStage.id) {
      case 'volume': return <VolumeTool />;
      case 'mass': return <MassTool />;
      case 'transfer': return <TransferTool />;
      case 'temp': return <TempTool />;
      default: return null;
    }
  };

  return (
    <div className="flex flex-col min-h-[650px] bg-white">
      {/* 상단 헤더 및 가이드 */}
      <div className="p-6 bg-slate-50 border-b border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <span className="px-3 py-1 bg-blue-600 text-white text-xs rounded-full font-bold">
            STAGE {currentIdx + 1}
          </span>
          <span className="text-slate-400 text-xs font-mono">{currentIdx + 1} / {stages.length}</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-800">{currentStage.tool}</h2>
        <p className="text-blue-600 font-medium mt-1">🎯 목표: {currentStage.goal}</p>
        
        <div className="mt-4 grid grid-cols-1 gap-2">
          {currentStage.instructions.map((text, i) => (
            <div key={i} className="flex items-start bg-white p-2 rounded border border-slate-100 shadow-sm text-sm text-slate-600">
              <span className="text-blue-500 mr-2">✔</span> {text}
            </div>
          ))}
        </div>
      </div>

      {/* 시뮬레이션 인터랙션 영역 */}
      <div className="flex-grow relative flex items-center justify-center p-8 bg-slate-100">
        <div className="w-full max-w-2xl aspect-video bg-white rounded-xl shadow-inner border border-slate-200 flex items-center justify-center">
          {renderTool()}
        </div>
      </div>

      {/* 하단 컨트롤 바 */}
      <div className="p-4 bg-white border-t border-slate-200 flex justify-between items-center">
        <button 
          onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
          disabled={currentIdx === 0}
          className="px-6 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-30 transition-all"
        >
          이전 도구
        </button>
        
        <div className="flex gap-2">
          {stages.map((_, i) => (
            <div key={i} className={`w-2 h-2 rounded-full ${i === currentIdx ? 'bg-blue-600' : 'bg-slate-300'}`} />
          ))}
        </div>

        <button 
          onClick={() => {
            if (currentIdx === stages.length - 1) alert("모든 기초 실험 교육을 마쳤습니다!");
            else setCurrentIdx(prev => prev + 1);
          }}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all font-bold"
        >
          {currentIdx === stages.length - 1 ? "최종 완료" : "다음 단계로"}
        </button>
      </div>
    </div>
  );
}