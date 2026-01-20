'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import Header from '@/components/Header';
import { ArrowLeft, Calendar, Tag } from 'lucide-react';

export default function NoticeDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [notice, setNotice] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotice = async () => {
      const { data } = await supabase
        .from('notices')
        .select('*')
        .eq('id', id)
        .single();
      
      if (data) setNotice(data);
      setLoading(false);
    };
    fetchNotice();
  }, [id]);

  if (loading) return <div className="min-h-screen bg-white flex items-center justify-center font-black text-gray-200 uppercase tracking-widest">Loading...</div>;
  if (!notice) return <div className="min-h-screen bg-white flex items-center justify-center font-bold">공지사항을 찾을 수 없습니다.</div>;

  return (
    <div className="min-h-screen bg-[#F8F9FA] font-sans">
      <Header />
      <main className="pt-40 pb-20 px-6 flex justify-center">
        <div className="max-w-4xl w-full">
          {/* 상단 버튼 */}
          <button 
            onClick={() => router.back()}
            className="flex items-center gap-2 text-gray-400 font-black hover:text-black transition-all mb-10 uppercase tracking-tighter"
          >
            <ArrowLeft size={20} /> 돌아가기
          </button>

          {/* 메인 카드 */}
          <div className="bg-white rounded-[50px] shadow-sm border border-gray-100 p-12 md:p-16">
            <header className="mb-12 border-b border-gray-50 pb-12">
              <div className="flex items-center gap-3 mb-6">
                <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest ${notice.category === 'important' ? 'bg-sci-blue text-white' : 'bg-gray-100 text-gray-400'}`}>
                    {notice.category === 'important' ? 'Important' : 'Notice'}
                </span>
                <div className="flex items-center gap-1.5 text-gray-300 font-bold text-sm ml-2">
                  <Calendar size={14} />
                  {new Date(notice.created_at).toLocaleDateString()}
                </div>
              </div>
              <h1 className="text-4xl md:text-5xl font-black leading-tight tracking-tighter text-black">
                {notice.title}
              </h1>
            </header>

            <article className="text-lg md:text-xl text-gray-600 font-bold leading-relaxed whitespace-pre-wrap min-h-[300px]">
              {notice.content}
            </article>
          </div>
        </div>
      </main>
    </div>
  );
}