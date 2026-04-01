'use client';

import Link from 'next/link';
import Header from '@/components/Header';

export default function Home() {
  return (
    <div className="relative min-h-screen">
      <Header />
      {/* 배경 사진 영역 !! 추후 수정할 것 !! */}
      <div className="absolute inset-0 z-0 bg-slate-800" /> 
      
      <main className="relative z-10 flex flex-col items-center justify-center min-h-screen text-center text-white px-4">
        <h2 className="text-2xl font-light mb-2">더 생생한 과학 교육을 위한</h2>
        <h1 className="text-4xl md:text-5xl font-extrabold mb-6">다양한 학습 도구를 지금 바로 만나보세요.</h1>
        <p className="text-lg text-gray-300 mb-12">시뮬레이터 / 가상 실험 / 학습용 게임 등</p>

        <div className="flex flex-col md:flex-row gap-6 w-full max-w-2xl">
          {/* 로그인 후 이용(대시보드로 이동하며 isLoggedIn=true 전달) */}
          <Link
            href="/login?isLoggedIn=true"
            className="flex-1 bg-white/20 hover:bg-white/30 p-8 rounded-2xl transition-all border border-white/20"
          >
            <span className="block text-xl font-bold mb-2">로그인 후 이용하기</span>
            <span className="text-sm opacity-90">보다 체계적인 관리 시스템과 함께 이용할래요.</span>
          </Link>

          {/* 로그인 없이 이용(대시보드로 이동하며 isLoggedIn=false 전달) */}
          <Link 
            href="/dashboard/student/programs?isLoggedIn=false" 
            className="flex-1 bg-white/20 hover:bg-white/30 p-8 rounded-2xl transition-all border border-white/20"
          >          
            <span className="block text-xl font-bold mb-2">로그인 없이 이용하기</span>
            <span className="text-sm opacity-80">기본 프로그램만 이용할래요.</span>
          </Link>
        </div>
      </main>
    </div>
  );
}