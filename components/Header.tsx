'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { getUserProfile } from '@/lib/api';
import { Database } from '@/types/database.types';

type Profile = Database['public']['Tables']['profiles']['Row'];
type SubMenuItem = {
  name: string;
  href: string;
  requiresAuth?: boolean;
  badge?: boolean;
};

type MenuItem = {
  name: string;
  href: string;
  requiresAuth?: boolean;
  badge?: boolean;
  sub?: SubMenuItem[];
};

export default function Header() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // [추가] 로그인 안내 모달 상태
  const [showLoginModal, setShowLoginModal] = useState(false);
  
  // [추가] 뱃지 알림 상태
  const [hasNewNotice, setHasNewNotice] = useState(false);
  const [hasUnreadQa, setHasUnreadQa] = useState(false);

  // 유저 정보 및 알림 뱃지 데이터 불러오기
  useEffect(() => {
    // 💡 useEffect 내부로 이동하여 데이터 갱신을 최적화
    const fetchUserAndBadges = async (user: any) => {
      try {
        // 🚨 중요: 여기서 setLoading(true)를 지웠어! 
        // 탭을 왔다 갔다 하면서 데이터를 백그라운드에서 다시 불러올 때 기존 화면을 날리지 않게 해줘.

        // 1. 유저 프로필 조회
        const currentUser = await getUserProfile(user.id);
        setProfile(currentUser);

        // 2. 알림 뱃지 확인 (날짜 계산)
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);

        // 🚀 중요: Promise.all을 위한 병렬 네트워크 요청 준비
        const noticeReq = supabase
          .from('notices')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', weekAgo.toISOString());

        const qaReq = currentUser?.role === 'student' 
          ? supabase
              .from('class_qa')
              .select('*', { count: 'exact', head: true })
              .eq('student_id', currentUser.id)
              .eq('is_answered', true)
              .eq('is_read', false)
          : Promise.resolve({ count: 0 }); // 학생이 아니면 요청 안 함

        // 🚀 두 개의 DB 요청을 동시에 출발시켜서 속도를 2배 이상 단축!
        const [noticeRes, qaRes] = await Promise.all([noticeReq, qaReq]);

        setHasNewNotice((noticeRes.count || 0) > 0);
        setHasUnreadQa((qaRes.count || 0) > 0);

      } catch (err) {
        console.error('데이터 로드 실패:', err);
      } finally {
        setLoading(false); // 최초 1회 로딩만 풀어줌
      }
    };

    // onAuthStateChange가 초기 로딩과 탭 이동 시의 세션 갱신을 모두 통제함
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        fetchUserAndBadges(session.user);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription?.unsubscribe();
  }, []); // 의존성 배열 비움

  const getLogoHref = () => {
    if (!profile) return "/";
    if (profile.role === 'admin') return "/admin/dashboard"; 
    return profile.role === 'teacher' ? "/dashboard/teacher" : "/dashboard/student";
  };

  // [수정] 역할(role)에 따른 다이내믹 메뉴 구성
  const getMenuConfig = (): MenuItem[] => {
    if (profile?.role === 'admin') {
      return [
        { name: '관리자 센터', href: '/admin/dashboard' },
        { name: '프로그램 관리', href: '/admin/programs' },
        { name: '전체 공지사항 관리', href: '/admin/notices' },
        { name: '문의/답변 관리', href: '/admin/support' },
      ];
    } else if (profile?.role === 'teacher') {
      return [
        { name: '학습 프로그램 탐색', href: '/dashboard/teacher/programs' },
        { name: '나의 학급 관리', href: '/dashboard/teacher/class-space', sub: [
          { name: '전체 학급 목록 보기', href: '/dashboard/teacher/class-space' },
          { name: '학급 공지사항 관리', href: '/notices?tab=class' },
          { name: '질문 답변(Q&A) 관리', href: '/dashboard/not-yet' }
        ]},
        { name: '공지사항', href: '/notices', badge: hasNewNotice },
        { name: '문의 게시판', href: '/support' },
      ];
    } else {
      // 학생 및 비로그인(게스트) 사용자 메뉴
      return [
        { name: '학습 프로그램', href: '/dashboard/student/programs', requiresAuth: false },
        { name: '나의 학습 현황', href: '/dashboard/learning-data', requiresAuth: true },
        { name: '우리 반의 학습 공간', href: '/dashboard/student/class-space', requiresAuth: true, sub: [
          { name: '나의 학급 선택하기', href: '/dashboard/student/class-space', requiresAuth: true },
          { name: '학급 공지사항', href: '/notices?tab=class', requiresAuth: true },
          { name: 'Q&A 게시판', href: '/dashboard/not-yet', requiresAuth: true, badge: hasUnreadQa }
        ]},
        { name: '공지사항', href: '/notices', requiresAuth: false, badge: hasNewNotice },
        { name: '문의 게시판', href: '/support', requiresAuth: false },
      ];
    }
  };

  const menuItems = getMenuConfig();

  // [추가] 메뉴 클릭 핸들러 (비로그인 제한 처리)
  const handleMenuClick = (e: React.MouseEvent, requiresAuth?: boolean, href?: string) => {
    if (requiresAuth && !profile) {
      e.preventDefault(); // 페이지 이동 막기
      setIsSidebarOpen(false); // 사이드바 닫기
      setShowLoginModal(true); // 모달 띄우기
    } else {
      setIsSidebarOpen(false); // 정상 이동 시 사이드바만 닫기
    }
  };

  return (
    <>
      {/* 상단 헤더 영역 */}
      <header className="fixed top-0 w-full bg-white border-b border-black z-40 h-16">
        <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
          <Link href={getLogoHref()} className="flex items-center">
            <Image 
              src="/SCIIT.png" 
              alt="SCIIT Logo" 
              width={100} 
              height={40} 
              className="h-8 w-auto object-contain" 
              priority 
            />
          </Link>

          <div className="flex items-center gap-6">
            {!loading && (
              profile ? (
                <div 
                  onClick={() => {
                    if (profile.role !== 'admin') router.push('/profile');
                  }} 
                  className={`flex items-center gap-2 group relative ${profile.role === 'admin' ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  <div className="flex flex-col items-end">
                    <span className="font-bold text-black text-sm group-hover:text-sci-blue transition-colors">
                      {profile.full_name} 님
                    </span>
                    <span className="text-[10px] text-sci-blue font-bold uppercase tracking-tighter">
                      {profile.role === 'teacher' ? '선생님' : profile.role === 'admin' ? '관리자' : '학생'}
                    </span>
                  </div>
                  <span className="text-[10px]">▼</span>
                  
                  <div className="absolute top-full right-0 mt-0 pt-2 w-32 hidden group-hover:block z-50">
                    <div className="bg-white border border-black shadow-xl">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation(); 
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
          
          <div className="flex justify-between items-start mb-8">
            <div 
              className={`flex items-center gap-2 transition-opacity ${profile?.role === 'admin' ? 'cursor-default' : 'cursor-pointer hover:opacity-80'}`}
              onClick={() => { 
                if (profile?.role !== 'admin') {
                  setIsSidebarOpen(false); 
                  if(profile) router.push('/profile'); 
                  else setShowLoginModal(true); // 비로그인 시 프로필 누르면 로그인 유도
                }
              }}
            >
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center border border-gray-300 shadow-sm text-lg overflow-hidden">
                <span className="translate">👤</span>
              </div>
              <div className="text-sm">
                <p className="font-bold text-gray-900">{profile?.full_name || '게스트'}님</p>
                <p className="text-[10px] text-gray-500 font-bold uppercase">{profile ? profile.role : '로그인 필요'}</p>
              </div>
            </div>
            <button onClick={() => setIsSidebarOpen(false)} className="text-2xl font-light hover:scale-110 transition-transform p-1">✕</button>
          </div>

          {/* 메뉴 내비게이션 */}
          <nav className="flex flex-col gap-1 overflow-y-auto no-scrollbar">
            {menuItems.map((item, idx) => (
              <div key={idx} className="mb-2">
                <Link 
                  href={item.href} 
                  onClick={(e) => handleMenuClick(e, item.requiresAuth, item.href)} 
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
                        onClick={(e) => handleMenuClick(e, sub.requiresAuth, sub.href)} 
                        className="p-2 pl-6 flex justify-between items-center text-xs font-bold text-gray-600 border-b border-gray-200 hover:text-black transition-colors"
                      >
                        {sub.name}
                        {sub.badge && <span className="w-1.5 h-1.5 bg-red-500 rounded-full mr-2"></span>}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>

          <div className="mt-auto pt-4 border-t border-gray-300">
             <p className="text-[10px] text-gray-400 font-bold tracking-widest uppercase">© 2026 Science Lab Center</p>
          </div>
        </div>
      </aside>

      {/* 🔒 비로그인 사용자 전용 로그인 안내 모달 */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[80] flex items-center justify-center p-6">
          <div className="bg-white w-full max-w-sm rounded-[35px] p-8 shadow-2xl text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl shadow-inner">
              🔒
            </div>
            <h3 className="text-xl font-black mb-2 text-black tracking-tight">로그인이 필요합니다</h3>
            <p className="text-sm text-gray-500 font-bold mb-8 leading-relaxed">해당 기능은 로그인 후 이용하실 수 있습니다.<br/>지금 로그인하시겠습니까?</p>
            
            <div className="flex gap-3">
              <button 
                onClick={() => setShowLoginModal(false)} 
                className="flex-1 py-4 bg-gray-100 text-gray-500 rounded-2xl font-bold text-sm hover:bg-gray-200 transition-colors"
              >
                닫기
              </button>
              <button 
                onClick={() => {
                  setShowLoginModal(false);
                  router.push('/login');
                }} 
                className="flex-1 py-4 bg-black text-white rounded-2xl font-black text-sm shadow-lg hover:bg-gray-800 transition-colors"
              >
                로그인하기
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}