'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Trophy, MessageCircle, Megaphone, Image as ImageIcon, ArrowLeft, Star, PlayCircle } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function StudentClassDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [className, setClassName] = useState('학급 정보 로딩 중...');
  const [userName, setUserName] = useState('');
  const [assignedPrograms, setAssignedPrograms] = useState<any[]>([]);

  useEffect(() => {
    fetchClassInfo();
    fetchAssignedPrograms();
  }, [id]);

  const fetchClassInfo = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', session.user.id).single();
      if (profile) setUserName(profile.full_name);
    }

    const { data } = await supabase.from('classrooms').select('name').eq('id', id).single();
    if (data) setClassName(data.name);
  };

  // 배정된 프로그램 목록 가져오기
const fetchAssignedPrograms = async () => {
    const { data } = await supabase
      .from('class_programs') // 테이블명 수정
      .select(`
        assigned_at,
        programs (
          id,
          title
        )
      `) // 조인을 통해 제목 가져오기
      .eq('classroom_id', id)
      .order('assigned_at', { ascending: false });
    
    if (data) setAssignedPrograms(data);
  };

  const menus = [
    { title: '명예의 전당', desc: '우리 반 배지 랭킹 확인', icon: <Trophy size={28} />, color: 'bg-yellow-50 text-yellow-600', path: 'hall-of-fame' },
    { title: '활동 게시판', desc: '실험 활동 사진 공유하기', icon: <ImageIcon size={28} />, color: 'bg-blue-50 text-blue-600', path: 'activities' },
    { title: '학급 공지', desc: '선생님의 공지사항 확인', icon: <Megaphone size={28} />, color: 'bg-purple-50 text-purple-600', path: 'notices' },
    { title: '학급 질문답변', desc: '선생님께 질문하기', icon: <MessageCircle size={28} />, color: 'bg-green-50 text-green-600', path: 'qa' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* 뒤로가기 네비게이션 */}
        <button 
          onClick={() => router.push('/dashboard/student/class-space')} 
          className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-10 transition-all font-sans"
        >
          <ArrowLeft size={18} /> 학급 목록으로 돌아가기
        </button>

        {/* 학급 이름 및 인사말 */}
        <div className="mb-12">
          <h1 className="text-4xl font-black tracking-tighter uppercase mb-3 text-black font-sans">{className}</h1>
          <p className="text-gray-500 font-bold text-lg font-sans">{userName} 님, 즐거운 탐험 되세요!</p>
        </div>

        {/* [배정된 학습 프로그램] 섹션 추가 */}
        <div className="mb-12">
          <h3 className="text-xl font-black mb-6 flex items-center gap-2 text-black">
            <PlayCircle size={24} className="text-sci-blue" /> 이번 시간 학습 프로그램
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {assignedPrograms.length > 0 ? assignedPrograms.map((prog) => (
              <div 
                key={prog.programs.id} // prog.id 대신 조인된 프로그램의 id 사용
                className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm flex justify-between items-center group cursor-pointer hover:border-black transition-all"
              >
                {/* 중요: prog.program_title 대신 아래와 같이 접근 */}
                <span className="font-black text-black group-hover:text-sci-blue transition-colors">
                  {prog.programs?.title} 
                </span>
                <PlayCircle className="text-gray-200 group-hover:text-black" size={24} />
              </div>
            )) : (
              <div className="col-span-full py-12 bg-white rounded-[40px] text-center border-2 border-dashed border-gray-100 text-gray-300 font-bold uppercase tracking-widest text-xs">
                배정된 학습 프로그램이 없습니다.
            </div>
          )}
        </div>
      </div>

        {/* [명예의 전당] 상단 고정 섹션 */}
        <div className="bg-black rounded-[45px] p-10 mb-12 text-white flex flex-col md:flex-row justify-between items-center shadow-2xl relative overflow-hidden">
          <div className="absolute right-[-30px] top-[-30px] opacity-10 rotate-12">
            <Trophy size={240} />
          </div>
          
          <div className="flex items-center gap-8 relative z-10">
            <div className="w-24 h-24 bg-yellow-400 rounded-full flex items-center justify-center text-black shadow-lg shadow-yellow-400/20">
              <Star size={48} fill="currentColor" />
            </div>
            <div>
              <p className="text-yellow-400 font-black text-sm uppercase tracking-widest mb-2 font-sans">주간 명예의 전당</p>
              <h2 className="text-3xl font-black tracking-tight font-sans text-white">이번 달 탐구왕: 김철수 학생</h2>
            </div>
          </div>
          
          <button 
            onClick={() => router.push(`/dashboard/student/class-space/${id}/hall-of-fame`)}
            className="mt-8 md:mt-0 bg-white text-black px-10 py-5 rounded-[25px] font-black text-sm hover:bg-yellow-400 transition-all active:scale-95 relative z-10 shadow-lg font-sans uppercase"
          >
            전체 순위 확인
          </button>
        </div>

        {/* 4분할 메뉴 그리드 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {menus.map((menu) => (
            <div 
              key={menu.path}
              onClick={() => router.push(`/dashboard/student/class-space/${id}/${menu.path}`)}
              className="bg-white p-9 rounded-[45px] shadow-sm border border-gray-100 cursor-pointer hover:border-black hover:shadow-md transition-all group"
            >
              <div className={`w-16 h-16 ${menu.color} rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform`}>
                {menu.icon}
              </div>
              <h4 className="text-xl font-black mb-2 font-sans text-black">{menu.title}</h4>
              <p className="text-sm text-gray-400 font-bold leading-tight font-sans">{menu.desc}</p>
            </div>
          ))}
        </div>

        {/* 최근 피드 미리보기 영역 */}
        <div className="bg-white p-10 rounded-[45px] shadow-sm border border-gray-100 text-black">
           <div className="flex justify-between items-center mb-10">
             <h3 className="text-xl font-black flex items-center gap-2 font-sans">
               <ImageIcon size={24} className="text-sci-blue" /> 최근 학급 활동 게시물
             </h3>
             <button 
               onClick={() => router.push(`/dashboard/student/class-space/${id}/activities`)} 
               className="text-sm font-black text-gray-400 hover:text-black uppercase tracking-widest font-sans"
             >
               전체 보기 +
             </button>
           </div>
           
           <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
             {[1, 2, 3, 4].map((i) => (
               <div key={i} className="aspect-video bg-gray-50 rounded-[35px] border-2 border-dashed border-gray-100 flex items-center justify-center group cursor-pointer hover:bg-white hover:border-sci-blue transition-all">
                 <span className="text-gray-300 font-black text-xs uppercase text-center px-4 font-sans group-hover:text-sci-blue">
                   공유된<br/>사진이 없습니다
                 </span>
               </div>
             ))}
           </div>
        </div>

      </div>
    </div>
  );
}