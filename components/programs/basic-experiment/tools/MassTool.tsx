"use client";
import React, { useState } from 'react';

export default function MassTool() {
  const [hasTare, setHasTare] = useState(false);
  const [mass, setMass] = useState(0);

  return (
    <div className="text-center space-y-6">
      <div className="bg-slate-800 p-4 rounded-lg border-4 border-slate-600 inline-block min-w-[200px]">
        <div className="bg-green-100 text-slate-900 font-mono text-3xl py-2 px-4 rounded shadow-inner">
          {hasTare ? mass.toFixed(2) : (mass + 15.20).toFixed(2)} <span className="text-sm text-slate-500">g</span>
        </div>
      </div>
      
      <div className="flex flex-col gap-3 items-center">
        <div className="flex gap-2">
          <button onClick={() => setHasTare(true)} className="px-4 py-2 bg-yellow-500 text-white rounded-md font-bold text-sm">영점 조절 (Tare)</button>
          <button onClick={() => setMass(25.45)} className="px-4 py-2 bg-slate-700 text-white rounded-md font-bold text-sm">시료 올리기</button>
        </div>
        <p className="text-xs text-slate-400 font-medium">※ 반드시 용기를 먼저 올리고 영점을 맞추세요.</p>
      </div>
    </div>
  );
}