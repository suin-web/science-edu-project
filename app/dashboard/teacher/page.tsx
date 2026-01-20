'use client';

import React, { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';

export default function TeacherDashboard() {
  const [notices, setNotices] = useState<any[]>([]);

  // DB에서 최신 공지사항 3개 가져오기
  useEffect(() => {
    const fetchRecentNotices = async () => {
      const { data } = await supabase
        .from('notices')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(3);
      if (data) setNotices(data);
    };
    fetchRecentNotices();
  }, []);

  return (
    <div className="min-h-screen bg-white font-sans">
      <Header />
      
      {/* 1. 주요 콘텐츠 섹션 (기존 레이아웃 유지) */}
      <section 
        style={{ backgroundColor: '#111827' }} 
        className="pt-40 pb-32 px-6 flex justify-center w-full"
      >
        <div className="max-w-4xl w-full">
          <h2 className="text-center text-3xl font-bold mb-20 text-white tracking-tight">주요 콘텐츠</h2>
          
          <div className="flex flex-row justify-center items-stretch gap-12 w-full">
            {[
              { name: '학습 프로그램', img: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d', path: '/dashboard/teacher/programs' },
              { name: '우리 반의 학습 공간', img: 'https://images.unsplash.com/photo-1427504494785-3a9ca7044f45', path: '/dashboard/teacher/class-space' }
            ].map((item) => (
              <Link
                key={item.name} 
                href={`${item.path}?isLoggedIn=true`}
                className="flex-1 max-w-[360px] group relative overflow-hidden rounded-[30px] transition-all hover:scale-[1.03] active:scale-95 shadow-2xl border border-white/10">
                <div className="absolute inset-0 z-0">
                  <img src={item.img} alt={item.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 opacity-60" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                </div>

                <div className="relative z-10 h-[400px] p-10 flex flex-col justify-end text-left">
                  <span className="text-white text-3xl font-bold leading-tight drop-shadow-lg">
                    {item.name}
                  </span>
                  <div className="w-12 h-1.5 bg-sci-blue mt-5 transition-all group-hover:w-full" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 2. 공지사항 섹션: 학생 대시보드와 통일성 있게 수정 */}
      <section className="bg-white py-24 px-6 flex justify-center w-full">
        <div className="max-w-6xl w-full text-center">
          {/* 공지사항 제목 클릭 시 전체 목록으로 이동 */}
          <Link href="/notices" className="inline-block group">
            <h2 className="text-3xl font-bold mb-16 text-black tracking-tight group-hover:text-sci-blue transition-colors">
              공지사항 <span className="text-gray-300 ml-2 group-hover:translate-x-2 inline-block transition-transform">→</span>
            </h2>
          </Link>
          
          <div className="overflow-x-auto no-scrollbar pb-10 px-4">
            <div className="flex flex-row gap-8 min-w-max">
              {notices.length > 0 ? notices.map((notice) => (
                <Link 
                  key={notice.id} 
                  href={`/notices/${notice.id}`} // 개별 공지글 상세로 이동
                  className="w-[340px] h-[340px] border border-gray-100 rounded-[40px] p-10 bg-white flex flex-col shrink-0 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all text-left group"
                >
                  <div className="flex items-start gap-3 mb-6">
                    {/* 필독(important)일 경우 뱃지 표시 */}
                    {notice.category === 'important' && (
                      <span className="bg-sci-blue text-white text-[10px] font-bold w-6 h-6 flex items-center justify-center rounded shrink-0">
                        N
                      </span>
                    )}
                    <h3 className="text-xl font-bold leading-tight group-hover:text-sci-blue transition-colors line-clamp-2">
                      {notice.title}
                    </h3>
                  </div>
                  <p className="text-gray-500 text-lg leading-relaxed break-keep line-clamp-4">
                    {notice.content}
                  </p>
                </Link>
              )) : (
                <div className="w-full py-20 text-gray-300 font-bold">등록된 공지사항이 없습니다.</div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}