'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { getUserProfile } from '@/lib/api';

export default function AdminDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push('/login');

      const profile = await getUserProfile(session.user.id);
      // 교사(teacher) 역할이거나 별도 관리자 계정 체크
      if (profile?.role !== 'teacher') {
        alert('관리자 권한이 없습니다.');
        router.push('/');
      }
      setLoading(false);
    };
    checkAdmin();
  }, []);

  const adminMenus = [
    { title: '문의 답변 관리', desc: '학생들의 1:1 문의 확인 및 답변', icon: '💬', href: '/admin/support' },
    { title: '공지사항 등록', desc: '전체 공지사항 작성 및 관리', icon: '📢', href: '/admin/notices' },
    { title: '프로그램 관리', desc: '새로운 학습 프로그램 등록', icon: '🧪', href: '/admin/programs' },
    { title: '사용량 통계', desc: '전체 학습 진도 및 접속 통계', icon: '📊', href: '/admin/stats' },
  ];

  if (loading) return <div className="pt-32 text-center font-bold">권한 확인 중...</div>;

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-6">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-black mb-2 italic">ADMIN CENTER</h1>
        <p className="text-gray-400 font-bold text-xs uppercase mb-10">Management Control Panel</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {adminMenus.map((menu, idx) => (
            <div 
              key={idx} 
              onClick={() => router.push(menu.href)}
              className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm hover:shadow-xl transition-all cursor-pointer group"
            >
              <span className="text-4xl mb-4 block group-hover:scale-110 transition-transform">{menu.icon}</span>
              <h3 className="text-xl font-bold mb-2">{menu.title}</h3>
              <p className="text-gray-400 text-sm font-medium">{menu.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}