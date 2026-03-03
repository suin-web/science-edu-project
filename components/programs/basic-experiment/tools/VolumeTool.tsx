"use client";
import React, { useState } from 'react';

export default function VolumeTool() {
  const [angle, setAngle] = useState<'high' | 'level' | 'low'>('high');
  
  return (
    <div className="text-center space-y-4">
      <div className="relative">
        {/* 눈높이에 따른 시각적 변화를 텍스트와 아이콘으로 대체 (추후 이미지 교체) */}
        <div className={`text-6xl mb-4 transition-transform duration-500 ${angle === 'level' ? 'scale-110' : 'scale-90 opacity-60'}`}>
          🧪
        </div>
        <p className="font-bold text-lg">
          {angle === 'level' ? "✅ 눈높이가 수평입니다 (정확)" : "❌ 눈높이가 맞지 않습니다"}
        </p>
        <p className="text-sm text-slate-500 italic">
          값: {angle === 'high' ? "35.2mL (오차 발생)" : angle === 'low' ? "34.8mL (오차 발생)" : "35.0mL (정확)"}
        </p>
      </div>
      
      <div className="flex gap-2 justify-center">
        {['high', 'level', 'low'].map((a) => (
          <button 
            key={a} 
            onClick={() => setAngle(a as any)}
            className={`px-3 py-1 rounded text-xs ${angle === a ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'}`}
          >
            {a === 'high' ? "위에서" : a === 'low' ? "아래에서" : "수평(정면)"}
          </button>
        ))}
      </div>
    </div>
  );
}