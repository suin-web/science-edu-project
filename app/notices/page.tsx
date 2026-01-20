'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Plus, Lock, ChevronDown } from 'lucide-react';
import { getGlobalNotices, getClassNotices, getMyClassrooms } from '@/lib/api';
import { supabase } from '@/lib/supabaseClient';

function NoticesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const type = searchParams.get('type');
  const classIdFromUrl = searchParams.get('classId');

  const [activeTab, setActiveTab] = useState<'global' | 'class'>('global');
  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [myClasses, setMyClasses] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [userRole, setUserRole] = useState<string>('');

  useEffect(() => {
    setActiveTab(type === 'class' ? 'class' : 'global');
  }, [type]);

  useEffect(() => {
    const initLoad = async () => {
      // 1. 세션 데이터 확인 강화
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return; 

      // 2. 프로필 조회 (single() 에러 방지를 위해 maybeSingle() 권장)
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .maybeSingle();

      if (profile) {
        setUserRole(profile.role);
        const classes = await getMyClassrooms(session.user.id, profile.role as any);
        const validClasses = classes || [];
        setMyClasses(validClasses);

        if (validClasses.length > 0) {
          // 3. URL 파라미터 우선 순위 적용
          const isMyClass = validClasses.some(c => c.id === classIdFromUrl);
          setSelectedClassId(isMyClass ? classIdFromUrl! : validClasses[0].id);
        }
      }
    };
    initLoad();
  }, [classIdFromUrl]);

  // 4. loadNotices 함수 개선 (데이터 로딩 완료 여부 체크)
  const loadNotices = async (mode: 'global' | 'class', id?: string) => {
    setLoading(true);
    try {
      if (mode === 'class') {
        // 내 학급 목록이 아직 로드되지 않았다면 대기
        if (!id) {
          setNotices([]);
          return;
        }
        // 보안 검증
        if (myClasses.length > 0 && !myClasses.some(c => c.id === id)) {
          setNotices([]);
          return;
        }
      }
      const data = mode === 'global' ? await getGlobalNotices() : await getClassNotices(id!);
      setNotices(data || []);
    } catch (error) {
      console.error('Notice load error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotices(activeTab, selectedClassId);
  }, [activeTab, selectedClassId, myClasses.length]); // 의존성 추가

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-10">
          <h1 className="text-4xl font-black uppercase tracking-tighter">공지사항</h1>
          
          {activeTab === 'class' && userRole === 'teacher' && selectedClassId && (
            <button 
              onClick={() => router.push(`/dashboard/teacher/class-space/${selectedClassId}/notices/write`)}
              className="flex items-center gap-2 bg-black text-white px-6 py-3 rounded-2xl font-black text-xs hover:bg-sci-blue transition-all shadow-lg"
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
                className={`px-10 py-4 rounded-[20px] font-black text-xs uppercase transition-all ${activeTab === tab ? 'bg-black text-white shadow-xl' : 'bg-white text-gray-400 border border-gray-100 hover:bg-gray-50'}`}
              >
                {tab === 'global' ? '서비스' : '나의 학급'}
              </button>
            ))}
          </div>

          {activeTab === 'class' && myClasses.length > 0 && (
            <div className="relative">
              <select 
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="appearance-none p-3 pr-10 bg-transparent border-b-2 border-black font-black text-xs outline-none cursor-pointer"
              >
                {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <ChevronDown className="absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" size={14} />
            </div>
          )}
        </div>

{/* 공지사항 본문 리스트 영역: 둥근 테두리 박스 내부 */}
        <div className="bg-white rounded-[45px] shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="p-24 text-center text-gray-300 font-black animate-pulse uppercase tracking-widest font-sans">
              Loading Data...
            </div>
          ) : activeTab === 'class' && selectedClassId && myClasses.length > 0 && !myClasses.some(c => c.id === selectedClassId) ? (
            <div className="p-24 text-center">
              <Lock size={48} className="mx-auto text-gray-200 mb-4" />
              <p className="text-gray-400 font-black uppercase font-sans">Access Denied</p>
            </div>
          ) : notices.length > 0 ? (
            notices.map((notice) => {
              // DB의 category 컬럼을 확인하여 필독 공지 여부를 결정해
              const isImportant = notice.category === 'important';

              return (
                <div key={notice.id} className="p-10 border-b border-gray-50 last:border-none group hover:bg-gray-50 transition-all cursor-pointer font-sans">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex flex-col gap-2">
                      {/* 뱃지: 필독일 때는 'IMPORTANT'를 우선적으로 보여줘 */}
                      <span className="text-[10px] font-black text-sci-blue bg-sci-blue/5 px-2 py-1 rounded-md uppercase tracking-widest w-fit">
                        {isImportant ? 'IMPORTANT' : (activeTab === 'global' ? (notice.category || 'NOTICE') : (notice.classrooms?.name || 'MY CLASS'))}
                      </span>
                      {/* 제목: 필독일 때 [필독] 문구를 추가하고 스타일을 강조해 */}
                      <h3 className="font-black text-xl text-black group-hover:text-sci-blue transition-colors leading-tight">
                        {isImportant && <span className="text-sci-blue mr-2">[필독]</span>}
                        {notice.title}
                      </h3>
                    </div>
                    <span className="text-[10px] font-black text-gray-300 uppercase">
                      {new Date(notice.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  {/* 본문 미리보기 */}
                  <p className="text-gray-500 font-bold text-sm leading-relaxed line-clamp-2">
                    {notice.content}
                  </p>
                </div>
              );
            })
          ) : (
            <div className="p-24 text-center text-gray-300 font-black uppercase tracking-widest font-sans">
              No Content Found
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function NoticesPage() {
  return (
    <Suspense fallback={<div className="pt-32 text-center font-black uppercase font-sans">Loading...</div>}>
      <NoticesContent />
    </Suspense>
  );
}