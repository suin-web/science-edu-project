'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { getUserProfile } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { Edit3, User, BookOpen, GraduationCap, Settings, LogOut } from 'lucide-react';
import Link from 'next/link';

export default function ProfileViewPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push('/login');
      
      try {
        const data = await getUserProfile(session.user.id);
        setProfile({ ...data, email: session.user.email });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [router]);

  if (loading) return <div className="pt-32 text-center font-bold">프로필 불러오는 중...</div>;
  if (!profile) return null;

  const isStudent = profile.role === 'student';

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-6 flex justify-center">
      <div className="max-w-md w-full space-y-6">
        
        {/* 상단 타이틀 */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-black tracking-tighter text-sci-dark">내 정보</h2>
          <p className="text-xs font-bold text-gray-400 uppercase mt-1">MY PROFILE</p>
        </div>

        {/* 💳 디지털 ID 카드 섹션 */}
        <div className={`relative overflow-hidden rounded-[40px] p-8 shadow-2xl text-white ${
          profile.role === 'teacher' ? 'bg-gradient-to-br from-[#111827] to-[#374151]' 
          : profile.role === 'admin' ? 'bg-gradient-to-br from-purple-900 to-indigo-900'
          : 'bg-gradient-to-br from-sci-blue to-blue-400' // 학생은 SCI 블루
        }`}>
          {/* 카드 배경 장식 */}
          <div className="absolute top-[-20px] right-[-20px] opacity-10">
            <User size={150} />
          </div>

          <div className="relative z-10">
            <div className="flex justify-between items-start mb-8">
              <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-lg text-[10px] font-black uppercase tracking-widest border border-white/30">
                {profile.role === 'teacher' ? 'TEACHER ID' : profile.role === 'admin' ? 'ADMIN ID' : 'STUDENT ID'}
              </div>
              <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/30">
                <span className="text-xl">👤</span>
              </div>
            </div>

            <div className="space-y-1 mb-6">
              <h3 className="text-3xl font-black tracking-tight">{profile.full_name}</h3>
              <p className="text-sm font-bold opacity-80">{profile.email}</p>
            </div>

            <div className="pt-6 border-t border-white/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen size={16} className="opacity-70" />
                <span className="text-sm font-bold">{profile.school_name || '소속 학교 없음'}</span>
              </div>
              
              {isStudent && (profile.grade || profile.class_room || profile.number) && (
                <div className="flex items-center gap-2">
                  <GraduationCap size={16} className="opacity-70" />
                  <span className="text-sm font-bold tracking-widest">
                    {profile.grade}학년 {profile.class_room}반 {profile.number}번
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 하단 메뉴 섹션 */}
        <div className="bg-white rounded-[35px] p-4 shadow-lg border border-gray-100">
          <Link href="/profile/edit" className="flex items-center justify-between p-5 hover:bg-gray-50 rounded-2xl transition-colors group">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-blue-50 text-sci-blue rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Edit3 size={18} />
              </div>
              <span className="font-bold text-gray-800 text-sm">프로필 수정하기</span>
            </div>
            <span className="text-gray-300 font-bold">{'>'}</span>
          </Link>
          
          <div className="h-[1px] bg-gray-50 mx-4 my-1"></div>

          <button onClick={async () => {
            await supabase.auth.signOut();
            window.location.href = '/';
          }} className="w-full flex items-center justify-between p-5 hover:bg-red-50 rounded-2xl transition-colors group">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-red-50 text-red-500 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <LogOut size={18} />
              </div>
              <span className="font-bold text-gray-800 text-sm group-hover:text-red-500 transition-colors">로그아웃</span>
            </div>
            <span className="text-gray-300 font-bold">{'>'}</span>
          </button>
        </div>

      </div>
    </div>
  );
}