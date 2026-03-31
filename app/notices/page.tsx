'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Plus, Lock, ChevronDown } from 'lucide-react';
import { getGlobalNotices, getClassNotices, getMyClassrooms } from '@/lib/api';
import { supabase } from '@/lib/supabaseClient';

function NoticesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // 대시보드 연결을 위한 파라미터 추출
  const tabFromUrl = searchParams.get('tab'); 
  const idFromUrl = searchParams.get('id'); 

  const [activeTab, setActiveTab] = useState<'global' | 'class'>('global');
  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [myClasses, setMyClasses] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [userRole, setUserRole] = useState<string>('');

  useEffect(() => {
    if (tabFromUrl === 'class') {
      setActiveTab('class');
    } else {
      setActiveTab('global');
    }
  }, [tabFromUrl]);

  useEffect(() => {
    const initLoad = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return; 

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

      if (profile) {
        setUserRole(profile.role);
        const classes = await getMyClassrooms(session.user.id, profile.role as any);
        const validClasses = classes || [];
        setMyClasses(validClasses);

        if (validClasses.length > 0) {
          const isMyClass = validClasses.some(c => c.id === idFromUrl);
          setSelectedClassId(isMyClass ? idFromUrl! : validClasses[0].id);
        }
      }
    };
    initLoad();
  }, [idFromUrl]);

  const loadNotices = async (mode: 'global' | 'class', id?: string) => {
    setLoading(true);
    try {
      if (mode === 'class') {
        if (!id) {
          setNotices([]);
          return;
        }
        if (myClasses.length > 0 && !myClasses.some(c => c.id === id)) {
          setNotices([]);
          return;
        }
      }
      const data = mode === 'global' ? await getGlobalNotices() : await getClassNotices(id!);
      setNotices(data || []);
    } catch (error) {
      console.error('공지 로드 에러:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotices(activeTab, selectedClassId);
  }, [activeTab, selectedClassId, myClasses.length]);

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-10">
          <h1 className="text-4xl font-black tracking-tighter">공지사항</h1>
          
          {activeTab === 'class' && userRole === 'teacher' && selectedClassId && (
            <button 
              onClick={() => router.push(`/dashboard/teacher/class-space/${selectedClassId}/notices/write`)}
              className="flex items-center gap-2 bg-black text-white px-6 py-3 rounded-2xl font-black text-base hover:bg-sci-blue transition-all shadow-lg"
            >
              <Plus size={16} /> 공지 작성하기
            </button>
          )}
        </div>

        <div className="flex justify-between items-end mb-8">
          <div className="flex gap-3">
            {['global', 'class'].map((tab) => (
              <button 
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`px-10 py-4 rounded-[20px] font-black text-base transition-all ${activeTab === tab ? 'bg-black text-white shadow-xl' : 'bg-white text-gray-400 border border-gray-100 hover:bg-gray-50'}`}
              >
                {tab === 'global' ? '서비스 공지' : '학급 공지'}
              </button>
            ))}
          </div>

          {activeTab === 'class' && myClasses.length > 0 && (
            <div className="relative">
              <select 
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="appearance-none p-3 pr-10 bg-transparent border-b-2 border-black font-black text-base outline-none cursor-pointer"
              >
                {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <ChevronDown className="absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" size={14} />
            </div>
          )}
        </div>

        <div className="bg-white rounded-[45px] shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="p-24 text-center text-gray-300 font-black animate-pulse tracking-widest">
              데이터를 불러오는 중입니다...
            </div>
          ) : activeTab === 'class' && selectedClassId && myClasses.length > 0 && !myClasses.some(c => c.id === selectedClassId) ? (
            <div className="p-24 text-center">
              <Lock size={48} className="mx-auto text-gray-200 mb-4" />
              <p className="text-gray-400 font-black">접근 권한이 없습니다</p>
            </div>
          ) : notices.length > 0 ? (
            notices.map((notice) => {
              const isImportant = notice.category === 'important';

              return (
                <div 
                  key={notice.id} 
                  // 👇 현재 탭이 'global(서비스 공지)'이면 꼬리표를 달아서 보내주도록 수정!
                  onClick={() => {
                    const isSystem = activeTab === 'global';
                    router.push(`/notices/${notice.id}${isSystem ? '?type=system' : ''}`);
                  }}
                  className="p-10 border-b border-gray-50 last:border-none group hover:bg-gray-50 transition-all cursor-pointer font-sans"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex flex-col gap-2">
                      <span className="text-sm font-black text-sci-blue bg-sci-blue/5 px-3 py-1 rounded-md tracking-wider w-fit">
                        {isImportant ? '필독 공지' : (activeTab === 'global' ? '서비스' : '우리 학급')}
                      </span>
                      <h3 className="font-black text-xl text-black group-hover:text-sci-blue transition-colors leading-tight">
                        {isImportant && <span className="text-sci-blue mr-2">[필독]</span>}
                        {notice.title}
                      </h3>
                    </div>
                    <span className="text-sm font-black text-gray-300">
                      {new Date(notice.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-gray-500 font-bold text-base leading-relaxed line-clamp-2">
                    {notice.content}
                  </p>
                </div>
              );
            })
          ) : (
            <div className="p-24 text-center text-gray-300 font-black tracking-widest">
              등록된 공지사항이 없습니다
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function NoticesPage() {
  return (
    <Suspense fallback={<div className="pt-32 text-center font-black">로딩 중...</div>}>
      <NoticesContent />
    </Suspense>
  );
}