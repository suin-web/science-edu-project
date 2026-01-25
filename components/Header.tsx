'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { getUserProfile } from '@/lib/api';
import { Database } from '@/types/database.types';

type Profile = Database['public']['Tables']['profiles']['Row'];

export default function Header() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // 유저 정보 불러오기
  const fetchUser = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const userProfile = await getUserProfile(session.user.id);
        setProfile(userProfile);
      } else {
        setProfile(null);
      }
    } catch (err) {
      console.error('유저 정보 로드 실패:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
    // 로그인 상태 변화 감지
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) fetchUser();
      else { setProfile(null); setLoading(false); }
    });
    return () => subscription?.unsubscribe();
  }, []);

  // 로고 클릭 시 이동할 경로 (역할별 대시보드)
const getLogoHref = () => {
  if (!profile) return "/";
  if (profile.role === 'admin') return "/admin/dashboard"; 
  return profile.role === 'teacher' ? "/dashboard/teacher" : "/dashboard/student";
};

  // 사이드바 메뉴 리스트
  const menuItems = [
    { name: '학습 프로그램', href: '/programs' },
    { name: '나의 학습 현황', href: '/dashboard/learning-data' },
    { name: '우리 반의 학습 공간', href: '/class-space', sub: [
      { name: '학급 공지사항', href: '/notices?type=class' },
      { name: 'Q&A 게시판', href: '/class-space/qna' }
    ]},
    { name: '공지사항', href: '/notices', badge: true },
    { name: '문의 게시판', href: '/support' },
  ];

  return (
    <>
      {/* 상단 헤더 영역 */}
      <header className="fixed top-0 w-full bg-white border-b border-black z-50 h-16">
        <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
          <Link href={getLogoHref()} className="flex items-center">
            {/* [수정] 기존 텍스트 로고 제거 후 이미지 로고 적용 */}
            <Image 
              src="/SCIIT.png" 
              alt="SCIIT Logo" 
              width={100} // 로고 비율에 맞춰 적절히 조절 (예: 가로 100px)
              height={40} // 로고 비율에 맞춰 적절히 조절 (예: 세로 40px)
              className="h-8 w-auto object-contain" // 높이를 헤더에 맞게 고정(h-8 = 32px), 가로는 자동
              priority // LCP 성능 최적화
            />
          </Link>

          <div className="flex items-center gap-6">
            {!loading && (
              profile ? (
                <div 
                  onClick={() => {
                  // 어드민이 아닐 때만 프로필 페이지로 이동
                  if (profile.role !== 'admin') {
                    router.push('/profile');
                  }
                }} 
                className={`flex items-center gap-2 group relative ${
                  profile.role === 'admin' ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                  <div className="flex flex-col items-end">
                    <span className="font-bold text-black text-sm group-hover:text-sci-blue transition-colors">
                      {profile.full_name} 님
                    </span>
                    <span className="text-[10px] text-sci-blue font-bold uppercase tracking-tighter">
                      {profile.role}
                    </span>
                  </div>
                  <span className="text-[10px]">▼</span>
                  
                  {/* 로그아웃 드롭다운 */}
                  <div className="absolute top-full right-0 mt-0 pt-2 w-32 hidden group-hover:block z-[60]">
                    <div className="bg-white border border-black shadow-xl">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation(); // 프로필 페이지 이동 방지
                          supabase.auth.signOut().then(() => window.location.href = "/");
                        }}
                        className="w-full text-left px-4 py-3 text-xs hover:bg-gray-100 font-bold text-black"
                      >
                        로그아웃
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <Link href="/login" className="text-sm font-bold text-gray-700 hover:text-black transition-colors">로그인</Link>
              )
            )}
            <button onClick={() => setIsSidebarOpen(true)} className="text-2xl hover:scale-110 transition-transform">☰</button>
          </div>
        </div>
      </header>

      {/* 사이드바 배경 오버레이 */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-[60]" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* 사이드바 본체 */}
      <aside className={`fixed top-0 right-0 h-full w-72 bg-[#E0E0E0] z-[70] shadow-2xl transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="p-6 flex flex-col h-full">
          
          {/* 유저 정보 및 닫기 버튼 영역 */}
          <div className="flex justify-between items-start mb-8">
            <div 
              className={`flex items-center gap-2 transition-opacity ${
                profile?.role === 'admin' ? 'cursor-default' : 'cursor-pointer hover:opacity-80'
              }`} // 관리자면 호버 효과랑 커서 모양을 없애
              onClick={() => { 
                // 관리자가 아닐 때만 작동하도록 가드(Guard)를 쳐줘
                if (profile?.role !== 'admin') {
                  setIsSidebarOpen(false); 
                  router.push('/profile'); 
                }
              }}
            >
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center border border-gray-300 shadow-sm text-lg">👤</div>
              <div className="text-sm">
                <p className="font-bold text-gray-900">{profile?.full_name || '게스트'}님</p>
                <p className="text-[10px] text-gray-500 font-bold uppercase">{profile ? profile.role : '로그인 필요'}</p>
              </div>
            </div>
            <button 
              onClick={() => setIsSidebarOpen(false)} 
              className="text-2xl font-light hover:scale-110 transition-transform p-1"
            >
              ✕
            </button>
          </div>

          {/* 메뉴 내비게이션 */}
          <nav className="flex flex-col gap-1 overflow-y-auto no-scrollbar">
            {menuItems.map((item, idx) => (
              <div key={idx} className="mb-2">
                <Link 
                  href={item.href} 
                  onClick={() => setIsSidebarOpen(false)} 
                  className="flex items-center justify-between p-3 bg-white border border-gray-200 hover:bg-gray-50 transition-colors shadow-sm"
                >
                  <span className="text-sm font-bold text-gray-800">{item.name}</span>
                  {item.badge && <span className="w-2 h-2 bg-red-500 rounded-full"></span>}
                </Link>
                {item.sub && (
                  <div className="flex flex-col mt-1">
                    {item.sub.map((sub, sIdx) => (
                      <Link 
                        key={sIdx} 
                        href={sub.href} 
                        onClick={() => setIsSidebarOpen(false)} 
                        className="p-2 pl-6 text-xs font-bold text-gray-600 border-b border-gray-200 hover:text-black transition-colors"
                      >
                        {sub.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* 하단 푸터 영역 */}
          <div className="mt-auto pt-4 border-t border-gray-300">
             <p className="text-[10px] text-gray-400 font-bold tracking-widest uppercase">© 2026 Science Lab Center</p>
          </div>
        </div>
      </aside>
    </>
  );
}