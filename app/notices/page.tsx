'use client';

import React, { useEffect, useState, Suspense } from 'react'; // Suspense 추가
import { useSearchParams } from 'next/navigation'; // 도구 추가
import { getGlobalNotices, getClassNotices, getMyClassrooms } from '@/lib/api';
import { supabase } from '@/lib/supabaseClient';

function NoticesContent() {
  const searchParams = useSearchParams();
  const type = searchParams.get('type'); // URL에서 ?type=... 값을 가져옴

  const [activeTab, setActiveTab] = useState<'global' | 'class'>('global');
  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [myClasses, setMyClasses] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');

  // 1. 페이지 접속 시 URL 파라미터에 따라 탭 결정
  useEffect(() => {
    if (type === 'class') {
      setActiveTab('class');
    } else {
      setActiveTab('global');
    }
  }, [type]);

  // 2. 초기 로드 (유저의 반 목록 가져오기)
  useEffect(() => {
    const initLoad = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
        if (profile) {
          const classes: any[] = await getMyClassrooms(session.user.id, profile.role as any);
          if (classes && classes.length > 0) {
            setMyClasses(classes);
            if (classes[0]?.id) setSelectedClassId(classes[0].id);
          }
        }
      }
    };
    initLoad();
  }, []);

  // 3. 탭이나 선택된 반이 바뀔 때 공지사항 다시 불러오기
  useEffect(() => {
    if (activeTab === 'class' && selectedClassId) {
      loadNotices('class', selectedClassId);
    } else if (activeTab === 'global') {
      loadNotices('global');
    }
  }, [activeTab, selectedClassId]);

  const loadNotices = async (type: 'global' | 'class', classId?: string) => {
    setLoading(true);
    try {
      const data = type === 'global' ? await getGlobalNotices() : await getClassNotices(classId!);
      setNotices(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-black mb-8 tracking-tighter text-sci-dark">NOTICES</h1>

        {/* 탭 메뉴 */}
        <div className="flex justify-between items-end mb-6">
          <div className="flex gap-2">
            <button 
              onClick={() => setActiveTab('global')}
              className={`px-8 py-3 rounded-2xl font-bold text-sm transition-all ${activeTab === 'global' ? 'bg-[#111827] text-white shadow-lg' : 'bg-white text-gray-400 border border-gray-100 hover:bg-gray-50'}`}
            >
              전체 공지
            </button>
            <button 
              onClick={() => setActiveTab('class')}
              className={`px-8 py-3 rounded-2xl font-bold text-sm transition-all ${activeTab === 'class' ? 'bg-[#111827] text-white shadow-lg' : 'bg-white text-gray-400 border border-gray-100 hover:bg-gray-50'}`}
            >
              우리 반 공지
            </button>
          </div>

          {/* 학급 공지 탭일 때 반 선택 드롭다운 표시 */}
          {activeTab === 'class' && myClasses.length > 1 && (
            <select 
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="p-2 bg-transparent border-b-2 border-black font-bold text-xs outline-none"
            >
              {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
        </div>

        {/* 게시판 리스트 */}
        <div className="bg-white rounded-[30px] shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="p-20 text-center text-gray-300 font-bold animate-pulse">데이터를 불러오는 중입니다...</div>
          ) : notices.length > 0 ? (
            notices.map((notice) => (
              <div key={notice.id} className="group p-8 border-b border-gray-50 last:border-none hover:bg-gray-50 transition-all cursor-pointer">
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-3">
                    {notice.category && (
                      <span className="px-2 py-1 bg-blue-50 text-sci-blue text-[10px] font-black rounded-md uppercase">
                        {notice.category}
                      </span>
                    )}
                    <h3 className="font-bold text-lg text-gray-900 group-hover:text-sci-blue transition-colors">{notice.title}</h3>
                  </div>
                  <span className="text-xs text-gray-300 font-medium">
                    {new Date(notice.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-gray-500 text-sm leading-relaxed line-clamp-2">{notice.content}</p>
              </div>
            ))
          ) : (
            <div className="p-20 text-center">
              <p className="text-gray-300 font-bold mb-2">공지사항이 없습니다.</p>
              <p className="text-gray-400 text-xs">새로운 소식이 등록되면 이곳에 표시됩니다.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function NoticesPage() {
  return (
    <Suspense fallback={<div className="pt-24 text-center">로딩 중...</div>}>
      <NoticesContent />
    </Suspense>
  );
}