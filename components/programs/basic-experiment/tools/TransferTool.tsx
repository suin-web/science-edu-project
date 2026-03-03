"use client";
import React, { useState } from 'react';

export default function TransferTool() {
  const [isUpsideDown, setIsUpsideDown] = useState(false);

  return (
    <div className="text-center space-y-6">
      <div className={`text-7xl transition-transform duration-300 ${isUpsideDown ? 'rotate-180' : 'rotate-0'}`}>
        💧
      </div>
      <div className="space-y-2">
        <button 
          onClick={() => setIsUpsideDown(!isUpsideDown)}
          className={`px-6 py-2 rounded-full font-bold transition-colors ${isUpsideDown ? 'bg-red-500 text-white' : 'bg-blue-100 text-blue-700'}`}
        >
          {isUpsideDown ? "⚠️ 거꾸로 들지 마세요!" : "스포이드 방향 바꾸기"}
        </button>
        <p className="text-sm text-slate-500">액체가 고무 쪽으로 흐르면 고무가 부식됩니다.</p>
      </div>
    </div>
  );
}