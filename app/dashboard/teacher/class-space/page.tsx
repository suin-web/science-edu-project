'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Copy, Settings, Trophy, Users, LayoutDashboard, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function TeacherClassManagement() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [classes, setClasses] = useState<any[]>([]);
  
  // 반 생성 모달/폼 상태
  const [newClassName, setNewClassName] = useState('');
  const [newClassDesc, setNewClassDesc] = useState('');

  useEffect(() => {
    fetchMyClasses();
  }, []);

  // 1. 내가 만든 학급 목록 불러오기
const fetchMyClasses = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { data, error } = await supabase
    .from('classrooms')
    .select(`
      *,
      classroom_members(count)
    `)
    .eq('teacher_id', user.id)
    .order('created_at', { ascending: false }); // 최신순 정렬 추가
  
  if (error) {
    console.error('Fetch error:', error);
  }
  
  if (data) setClasses(data);
};

  // 2. 반 생성 및 랜덤 초대 코드 생성 로직

const createClass = async () => {
  if (!newClassName) return alert('학급 이름을 입력해주세요!');
  
  setLoading(true);
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    alert('로그인 세션이 만료되었습니다. 다시 로그인해주세요.');
    setLoading(false);
    return;
  }

  const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

  const { data, error } = await supabase
    .from('classrooms')
    .insert([{
      name: newClassName,
      description: newClassDesc,
      invite_code: inviteCode,
      teacher_id: user.id,
      is_active: true
    }])
    .select(); // 실제 들어간 데이터를 확인하기 위해 추가

  if (error) {
    console.error('Class Creation Error:', error.message);
    alert(`생성 실패: ${error.message}`); // 어떤 에러인지 정확히 확인 가능
  } else if (data) {
    alert(`학급이 성공적으로 생성되었습니다! 초대코드: ${inviteCode}`);
    setNewClassName('');
    setNewClassDesc('');
    await fetchMyClasses(); // 다시 불러오기
  }
  setLoading(false);
};

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* 헤더 섹션 */}
        <div className="mb-10 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-black tracking-tighter uppercase">학급 관리 센터</h1>
            <p className="text-gray-500 font-bold text-lg">새로운 반을 개설하고 학생들의 활동을 관리하세요.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* 왼쪽: 새로운 학급 생성 폼 */}
          <div className="bg-white p-8 rounded-[40px] shadow-sm border border-gray-100 h-fit">
            <h3 className="text-lg font-black mb-6 flex items-center gap-2">
              <Plus size={20} className="text-sci-blue" /> 새로운 학급 개설
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-black text-gray-400 uppercase ml-2">학급 명칭</label>
                <input 
                  type="text" 
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="예: 2026학년도 통합과학 1반"
                  className="w-full mt-1 p-4 bg-gray-50 rounded-2xl border-none focus:ring-2 focus:ring-black font-bold text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-black text-gray-400 uppercase ml-2">학급 소개</label>
                <textarea 
                  value={newClassDesc}
                  onChange={(e) => setNewClassDesc(e.target.value)}
                  placeholder="반 학생들에게 보여줄 짧은 인사말"
                  className="w-full mt-1 p-4 bg-gray-50 rounded-2xl border-none focus:ring-2 focus:ring-black font-bold text-sm h-24"
                />
              </div>
              <button 
                onClick={createClass}
                disabled={loading}
                className="w-full py-4 bg-black text-white rounded-2xl font-black text-sm uppercase hover:bg-sci-blue transition-all active:scale-95 disabled:bg-gray-300"
              >
                {loading ? '생성 중...' : '학급 개설 및 코드 발급'}
              </button>
            </div>
          </div>

          {/* 오른쪽: 현재 운영 중인 학급 목록 및 명예의 전당 관리 */}
          <div className="lg:col-span-2 space-y-6">
            <h3 className="text-lg font-black flex items-center gap-2 ml-2">
              <LayoutDashboard size={20} /> 운영 중인 학급 목록
            </h3>
            
            {classes.length > 0 ? classes.map((cls) => (
              <div 
                key={cls.id} 
                className="bg-white p-8 rounded-[40px] shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-center gap-6 hover:shadow-md transition-shadow"
              >
                {/* [핵심] 텍스트 정보 영역 클릭 시 상세 페이지로 이동 */}
                <div 
                  className="flex-1 cursor-pointer group/title w-full"
                  onClick={() => router.push(`/dashboard/teacher/class-space/${cls.id}`)}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <span className="px-3 py-1 bg-sci-blue/10 text-sci-blue text-[10px] font-black rounded-full uppercase">Active</span>
                    <h4 className="text-xl font-black group-hover/title:text-sci-blue transition-colors flex items-center gap-2">
                      {cls.name} <ArrowRight size={18} className="opacity-0 group-hover/title:opacity-100 transition-opacity" />
                    </h4>
                  </div>
                  <p className="text-sm text-gray-400 font-bold mb-4">{cls.description || '등록된 소개글이 없습니다.'}</p>
                  
                  <div className="flex flex-wrap gap-4">
                    <div className="flex items-center gap-1 text-gray-500 text-xs font-bold">
                      <Users size={14} /> {cls.classroom_members?.[0]?.count || 0}명 참여 중
                    </div>
                    {/* 초대 코드 영역: 클릭 시 이동되지 않도록 e.stopPropagation 처리 */}
                    <div 
                      className="flex items-center gap-1 text-black text-xs font-black bg-gray-100 px-2 py-1 rounded-lg cursor-default"
                      onClick={(e) => e.stopPropagation()}
                    >
                      코드: {cls.invite_code} 
                      <Copy 
                        size={12} 
                        className="cursor-pointer hover:text-sci-blue ml-1" 
                        onClick={() => {
                          navigator.clipboard.writeText(cls.invite_code);
                          alert('초대 코드가 복사되었습니다!');
                        }} 
                      />
                    </div>
                  </div>
                </div>

                {/* 학급별 퀵 메뉴 버튼 */}
                <div className="flex gap-2 w-full md:w-auto">
                  <button 
                    onClick={() => router.push(`/dashboard/teacher/class-space/${cls.id}/hall-of-fame`)}
                    className="flex-1 md:flex-none p-4 bg-yellow-50 text-yellow-600 rounded-2xl hover:bg-yellow-600 hover:text-white transition-all group"
                    title="명예의 전당 관리"
                  >
                    <Trophy size={20} />
                  </button>
                  <button 
                    onClick={() => router.push(`/dashboard/teacher/class-space/${cls.id}/settings`)}
                    className="flex-1 md:flex-none p-4 bg-gray-50 text-gray-400 rounded-2xl hover:bg-black hover:text-white transition-all"
                    title="학급 설정"
                  >
                    <Settings size={20} />
                  </button>
                </div>
              </div>
            )) : (
              <div className="bg-white p-20 rounded-[40px] text-center border-2 border-dashed border-gray-100">
                <p className="text-gray-400 font-bold text-lg">아직 개설된 학급이 없습니다.<br/>왼쪽 폼에서 첫 번째 반을 만들어보세요!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}