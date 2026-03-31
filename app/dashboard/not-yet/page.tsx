'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Hammer, ArrowLeft, Sparkles } from 'lucide-react';

export default function NotYetPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center font-sans text-black p-6">
      <div className="max-w-md w-full bg-white rounded-[45px] p-12 text-center shadow-2xl border border-gray-100 relative overflow-hidden">
        
        {/* 우측 상단 배경 반짝이 장식 (포인트!) */}
        <div className="absolute top-[-20px] right-[-20px] text-sci-blue opacity-5 pointer-events-none">
          <Sparkles size={160} />
        </div>

        <div className="w-24 h-24 bg-gray-50 rounded-[25px] flex items-center justify-center mx-auto mb-8 relative z-10 border-2 border-dashed border-gray-200">
          <Hammer size={40} className="text-sci-blue" />
        </div>

        {/* 안내 텍스트 */}
        <h1 className="text-3xl font-black tracking-tighter mb-4 relative z-10 text-gray-800">
          서비스 준비 중
        </h1>
        <p className="text-gray-500 font-bold text-sm leading-relaxed mb-10 relative z-10">
          더 나은 학습 환경을 제공하기 위해<br />
          열심히 기능을 준비하고 있습니다.<br />
          조금만 기다려 주세요!
        </p>

        {/* 돌아가기 버튼 */}
        <button
          onClick={() => router.back()}
          className="w-full py-5 bg-black text-white rounded-[20px] font-black text-base shadow-lg hover:bg-gray-800 active:scale-95 transition-all relative z-10 flex items-center justify-center gap-2 tracking-widest"
        >
          <ArrowLeft size={20} /> 이전으로 돌아가기
        </button>
        
      </div>
    </div>
  );
}