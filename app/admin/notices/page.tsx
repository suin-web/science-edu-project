'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { Trash2, Megaphone, Plus, ArrowLeft } from 'lucide-react';

export default function AdminNoticeList() {
  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => { fetchNotices(); }, []);

  const fetchNotices = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('notices')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setNotices(data);
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('이 공지사항을 정말 삭제하시겠습니까?')) {
      await supabase.from('notices').delete().eq('id', id);
      fetchNotices();
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center font-sans">
      <div className="w-10 h-10 border-4 border-gray-200 border-t-black rounded-full animate-spin mb-4"></div>
      <p className="font-bold text-gray-400 text-lg">공지사항 로드 중...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-5xl mx-auto">
        
        {/* 헤더 영역: 신규 등록 및 돌아가기 버튼 배치 */}
        <div className="flex justify-between items-end mb-12">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase mb-3">공지사항 관리</h1>
            <p className="text-gray-500 font-bold text-lg">전체 공지사항을 작성하고 관리합니다.</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={() => router.push('/admin/dashboard')} 
              className="flex items-center gap-2 text-base font-black text-gray-400 hover:text-black transition-all pb-1 mr-2"
            >
              <ArrowLeft size={18} /> 돌아가기
            </button>
            <button 
              onClick={() => router.push('/admin/notices/new')}
              className="bg-black text-white px-8 py-4 rounded-2xl font-black text-base flex items-center gap-2 shadow-xl hover:bg-gray-800 active:scale-95 transition-all"
            >
              <Plus size={20} /> 새 공지 등록
            </button>
          </div>
        </div>

{/* 공지사항 리스트: 표준 글씨 크기 및 DB 스키마 로직 적용 */}
        <div className="space-y-6">
          {notices.length > 0 ? notices.map((notice) => {
            // DB의 category 컬럼 값이 'important'인지 확인하여 필독 여부를 결정해
            const isImportant = notice.category === 'important';

            return (
              <div key={notice.id} className="bg-white p-8 rounded-[40px] shadow-sm border border-gray-100 flex items-center justify-between group">
                <div className="flex items-center gap-6">
                  {/* 필독일 때 아이콘 박스 색상을 sci-blue 톤으로 변경 */}
                  <div className={`p-4 rounded-2xl ${isImportant ? 'bg-blue-50 text-sci-blue' : 'bg-gray-100 text-gray-400'}`}>
                    <Megaphone size={24} />
                  </div>
                  <div>
                    {/* 제목: 필독일 때 [필독] 문구를 추가해 */}
                    <h4 className="font-black text-xl mb-1">
                      {isImportant && <span className="text-sci-blue mr-2">[필독]</span>}
                      {notice.title}
                    </h4>
                    {/* 날짜 표시 표준 크기 준수 */}
                    <p className="text-sm font-bold text-gray-400 uppercase">
                      {new Date(notice.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                
                {/* 삭제 버튼 영역 */}
                <button 
                  onClick={() => handleDelete(notice.id)} 
                  className="p-4 text-gray-300 hover:text-red-500 transition-all hover:bg-red-50 rounded-2xl"
                  title="삭제"
                >
                  <Trash2 size={22} />
                </button>
              </div>
            );
          }) : (
            /* 데이터가 없을 때 표시되는 섹션 */
            <div className="text-center py-32 bg-white rounded-[45px] border-2 border-dashed border-gray-100">
              <p className="text-xl font-bold text-gray-300">등록된 공지사항이 없습니다.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}