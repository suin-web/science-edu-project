"use client";
import React, { useState } from 'react';

export default function TempTool() {
  const [isTouchingBottom, setIsTouchingBottom] = useState(true);

  return (
    <div className="text-center space-y-6">
      <div className="relative h-40 w-24 bg-blue-50 mx-auto rounded-b-xl border-2 border-slate-300 overflow-hidden">
        <div className={`absolute left-1/2 -translate-x-1/2 w-2 bg-red-500 transition-all duration-500 ${isTouchingBottom ? 'h-full top-0' : 'h-32 top-0'}`}>
          <div className="absolute bottom-0 w-4 h-4 bg-red-600 rounded-full -left-1"></div>
        </div>
        <div className="absolute bottom-0 w-full h-4 bg-blue-200 opacity-50"></div>
      </div>
      
      <div className="space-y-2">
        <button 
          onClick={() => setIsTouchingBottom(!isTouchingBottom)}
          className={`px-4 py-2 rounded font-bold ${!isTouchingBottom ? 'bg-green-500 text-white' : 'bg-slate-200 text-slate-700'}`}
        >
          {isTouchingBottom ? "온도계가 바닥에 닿음" : "올바른 위치 (중앙)"}
        </button>
        <p className="text-sm text-slate-500 italic">바닥에 닿으면 액체 온도가 아닌 용기 온도가 측정됩니다.</p>
      </div>
    </div>
  );
}