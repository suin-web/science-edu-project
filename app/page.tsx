'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import { X } from 'lucide-react';

export default function Home() {
  // 팝업 표시 여부 상태 (초기값은 false로 두고 useEffect로 켜서 Hydration 에러 방지!)
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    // 페이지 접속 시 팝업 띄우기
    setShowPopup(true);
  }, []);

  return (
    <div className="relative min-h-screen">
      <Header />
      {/* 배경 사진 영역 !! 추후 수정할 것 !! */}
      <div className="absolute inset-0 z-0 bg-slate-800" /> 
      
      {/* 💡 설문조사 팝업 (모달) */}
      {showPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-6 animate-in fade-in duration-300">
          <div className="bg-slate-800 border border-white/20 rounded-[35px] p-8 max-w-sm w-full text-center shadow-2xl relative flex flex-col items-center">
            
            {/* 우측 상단 닫기 아이콘 */}
            <button
              onClick={() => setShowPopup(false)}
              className="absolute top-6 right-6 text-gray-400 hover:text-white transition-colors active:scale-95"
            >
              <X size={24} />
            </button>
            
            <h3 className="text-2xl font-extrabold text-white mb-3 tracking-tight">사전 배포 설문조사</h3>
            <p className="text-gray-300 text-sm mb-6 leading-relaxed">
              더 나은 과학 교육 서비스를 위해<br/>소중한 의견을 들려주세요!
            </p>

            {/* PC/태블릿 권장 안내 박스 */}
            <div className="bg-blue-500/10 border border-blue-400/20 p-4 rounded-2xl mb-8 w-full">
               <p className="text-sm text-blue-300 font-bold leading-relaxed">
                 쾌적한 프로그램 이용을 위해<br/>태블릿이나 PC 환경 접속을 권장합니다.
               </p>
            </div>

            <a
              href="https://docs.google.com/forms/d/e/1FAIpQLSfvrIGOiU8DzVHyJgu4TWM8KYwrPUrshIU6X0k_kEnSm7kQWw/viewform?usp=publish-editor"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-white text-slate-900 py-4 rounded-2xl font-black text-base hover:bg-gray-200 transition-all shadow-lg active:scale-95 mb-4"
              onClick={() => setShowPopup(false)} // 링크 누르면 팝업도 같이 닫히게 센스 추가!
            >
              설문조사 바로가기
            </a>
            
            <button 
              onClick={() => setShowPopup(false)}
              className="text-gray-400 text-xs font-bold hover:text-white transition-colors uppercase tracking-widest"
            >
              닫기
            </button>
          </div>
        </div>
      )}

      {/* 기존 메인 컨텐츠 영역 */}
      <main className="relative z-10 flex flex-col items-center justify-center min-h-screen text-center text-white px-4 pt-16">
        <h2 className="text-2xl font-light mb-2">더 생생한 과학 교육을 위한</h2>
        <h1 className="text-4xl md:text-5xl font-extrabold mb-6 tracking-tight">다양한 학습 도구를 지금 바로 만나보세요.</h1>
        <p className="text-lg text-gray-300 mb-12">시뮬레이터 / 가상 실험 / 학습용 게임 등</p>

        <div className="flex flex-col md:flex-row gap-6 w-full max-w-2xl">
          {/* 로그인 후 이용 */}
          <Link
            href="/login?isLoggedIn=true"
            className="flex-1 bg-white/10 hover:bg-white/20 p-8 rounded-[30px] transition-all border border-white/20 backdrop-blur-md group"
          >
            <span className="block text-xl font-bold mb-2 group-hover:scale-105 transition-transform">로그인 후 이용하기</span>
            <span className="text-sm opacity-90 text-gray-300">보다 체계적인 관리 시스템과 함께 이용할래요.</span>
          </Link>

          {/* 로그인 없이 이용 */}
          <Link 
            href="/dashboard/student/programs?isLoggedIn=false" 
            className="flex-1 bg-white/10 hover:bg-white/20 p-8 rounded-[30px] transition-all border border-white/20 backdrop-blur-md group"
          >          
            <span className="block text-xl font-bold mb-2 group-hover:scale-105 transition-transform">로그인 없이 이용하기</span>
            <span className="text-sm opacity-80 text-gray-300">기본 프로그램만 이용할래요.</span>
          </Link>
        </div>
      </main>
    </div>
  );
}