'use client';

import React from 'react';

export default function ActionPanel() {
  return (
    // 버튼들을 가로로 나란히(flex) 정렬하고 가운데로(justify-center) 모아주는 박스
    <div className="w-full flex justify-center gap-4 mt-6">
      <button className="px-6 py-3 bg-[#1A233A] border border-cyan-500 text-cyan-400 rounded-lg hover:bg-cyan-900/50 transition-colors font-bold shadow-md">
        건설하기
      </button>
      <button className="px-6 py-3 bg-[#1A233A] border border-purple-500 text-purple-400 rounded-lg hover:bg-purple-900/50 transition-colors font-bold shadow-md">
        연구하기
      </button>
      <button className="px-6 py-3 bg-[#1A233A] border border-green-500 text-green-400 rounded-lg hover:bg-green-900/50 transition-colors font-bold shadow-md">
        협력하기
      </button>
      
      {/* 턴 넘기기 버튼은 특별하니까 꽉 찬 파란색으로 강조! */}
      <button className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors font-bold shadow-[0_0_15px_rgba(59,130,246,0.5)] ml-4">
        완료 (턴 넘기기)
      </button>
    </div>
  );
}