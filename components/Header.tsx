'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient'; //
import { getUserProfile } from '@/lib/api'; //
import { Database } from '@/types/database.types';

type Profile = Database['public']['Tables']['profiles']['Row'];

export default function Header() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // 사용자 정보 불러오기 로직 분리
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

    // 로그인/로그아웃 상태 변화 실시간 감지
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        fetchUser();
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  // 로고 클릭 시 이동 경로 결정
  const getLogoHref = () => {
    if (!profile) return "/";
    return profile.role === 'teacher' ? "/dashboard/teacher" : "/dashboard/student";
  };

  return (
    <header className="fixed top-0 w-full bg-white border-b border-black z-50 h-16">
      <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
        
        {/* 왼쪽 로고: 로그인 상태 및 역할에 따라 링크 변경 */}
        <Link href={getLogoHref()} className="flex items-center">
          <div className="border-2 border-black text-black font-black p-1 text-xs leading-none">
            SCIENCE<br/>LAB
          </div>
        </Link>

        {/* 오른쪽 영역 */}
        <div className="flex items-center gap-6">
          <button className="text-xl">🔍</button>
          
          {!loading && (
            profile ? (
              /* 로그인 된 상태 */
              <div className="flex items-center gap-2 cursor-pointer group relative">
                <div className="flex flex-col items-end">
                  <span className="font-bold text-black text-sm">
                    {profile.full_name} 님
                  </span>
                  <span className="text-[10px] text-sci-blue font-bold uppercase tracking-tighter">
                    {profile.role}
                  </span>
                </div>
                <span className="text-[10px]">▼</span>
                
                {/* 로그아웃 드롭다운 */}
                <div className="absolute top-full right-0 mt-0 pt-2 w-32 hidden group-hover:block">
                  <div className="bg-white border border-black shadow-xl">
                    <button 
                      onClick={async () => {
                        await supabase.auth.signOut();
                        window.location.href = "/"; // 로그아웃 후 메인으로 강제 이동
                      }}
                      className="w-full text-left px-4 py-3 text-xs hover:bg-gray-100 font-bold"
                    >
                      로그아웃
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* 로그인 안된 상태 */
              <Link href="/login" className="text-sm font-bold text-gray-700 hover:text-black transition-colors">
                로그인
              </Link>
            )
          )}
          
          <button className="text-2xl">☰</button>
        </div>
      </div>
    </header>
  );
}