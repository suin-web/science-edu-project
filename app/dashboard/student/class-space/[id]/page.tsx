'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Trophy, MessageCircle, Megaphone, Image as ImageIcon, ArrowLeft, Star, PlayCircle, Crown } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function StudentClassDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [className, setClassName] = useState('학급 정보 로딩 중...');
  const [classDescription, setClassDescription] = useState(''); 
  const [userName, setUserName] = useState('');
  const [assignedPrograms, setAssignedPrograms] = useState<any[]>([]);
  const [hallOfFameList, setHallOfFameList] = useState<any[]>([]); 
  
  // 👇 [추가] 새 공지사항 여부 상태
  const [hasNewNotice, setHasNewNotice] = useState(false);

  useEffect(() => {
    fetchClassInfo();
    fetchAssignedPrograms();
    fetchHallOfFame();
    checkNewNotices(); // 👇 [추가] 새 공지 확인 함수 실행
  }, [id]);

  // 👇 [추가] 최근 일주일 내 새 공지사항이 있는지 확인하는 함수
  const checkNewNotices = async () => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7); // 7일 이내 공지를 '새 공지'로 판별
    
    const { data } = await supabase
      .from('class_notices') // (💡 혹시 테이블 이름이 다르면 여기를 수정해줘!)
      .select('id')
      .eq('classroom_id', id)
      .gte('created_at', weekAgo.toISOString())
      .limit(1);
      
    if (data && data.length > 0) setHasNewNotice(true);
  };

  const fetchClassInfo = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', session.user.id).single();
      if (profile) setUserName(profile.full_name);
    }

    const { data } = await supabase.from('classrooms').select('name, description').eq('id', id).maybeSingle();
    if (data) {
      setClassName(data.name);
      setClassDescription(data.description || `${userName} 님, 반갑습니다.`);
    }
  };

  const fetchAssignedPrograms = async () => {
    const { data } = await supabase
      .from('class_programs')
      .select(`
        assigned_at,
        programs (
          id,
          title,
          thumbnail_url,
          subject,
          description,
          path_url
        )
      `) // 👈 [수정] 썸네일, 설명, 경로 등 필요한 정보 싹 다 가져오기!
      .eq('classroom_id', id)
      .order('assigned_at', { ascending: false });
    
    if (data) setAssignedPrograms(data);
  };

  const fetchHallOfFame = async () => {
    // [필터링 적용] 게시 중인 학생만 가져오기
    const { data } = await supabase
      .from('hall_of_fame')
      .select('award_name, student_name, student_id')
      .eq('classroom_id', id)
      .eq('is_active', true) 
      .order('created_at', { ascending: false })
      .limit(3);

    if (data) {
      const updatedList = await Promise.all(data.map(async (winner) => {
        const { count } = await supabase
          .from('hall_of_fame')
          .select('*', { count: 'exact', head: true })
          .eq('student_id', winner.student_id)
          .eq('classroom_id', id);
        return { ...winner, totalCount: count || 0 };
      }));
      setHallOfFameList(updatedList);
    }
  };

  // 메뉴 경로 수정: 공지사항 클릭 시 해당 학급 탭이 바로 뜨도록 설정
  const menus = [
    { title: '활동 게시판', desc: '실험 활동 사진 공유하기', icon: <ImageIcon size={28} />, color: 'bg-blue-50 text-blue-600', path: `activities` },
    { title: '학급 공지', desc: '선생님의 공지사항 확인', icon: <Megaphone size={28} />, color: 'bg-purple-50 text-purple-600', path: `/notices?id=${id}&tab=class` },
    { title: '학급 질문답변', desc: '선생님께 질문하기', icon: <MessageCircle size={28} />, color: 'bg-green-50 text-green-600', path: `/dashboard/not-yet` },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* 뒤로가기 네비게이션 */}
        <button 
          onClick={() => router.push('/dashboard/student/class-space')} 
          className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-10 transition-all text-base"
        >
          <ArrowLeft size={20} /> 학급 목록으로 돌아가기
        </button>

        {/* 학급 이름 및 학급 소개 */}
        <div className="mb-12">
          <h1 className="text-4xl font-black tracking-tighter uppercase mb-3 text-black">{className}</h1>
          <p className="text-gray-500 font-bold text-lg leading-relaxed whitespace-pre-wrap">
            {classDescription}
          </p>
        </div>

        {/* 🏆 [명예의 전당] 웅장한 블랙 & 골드 상단 섹션 */}
        <div className="bg-black rounded-[45px] p-10 mb-12 text-white flex flex-col md:flex-row justify-between items-center shadow-2xl relative overflow-hidden border border-yellow-500/20">
          <div className="absolute right-[-30px] top-[-30px] opacity-10 rotate-12 pointer-events-none">
            <Trophy size={240} />
          </div>
          
          <div className="flex-1 w-full relative z-10 text-black">
            <p className="text-yellow-400 font-black text-xl uppercase tracking-widest mb-6 flex items-center gap-2">
              <Crown size={20} fill="currentColor" /> 명예의 전당 챔피언
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {hallOfFameList.length > 0 ? (
                hallOfFameList.map((winner, index) => (
                  <div key={index} className="bg-white/5 border border-white/10 p-6 rounded-[30px] flex flex-col items-center text-center relative">
                    <div className="absolute top-4 right-4 bg-yellow-400 text-black text-xs px-2 py-0.5 rounded-full font-black shadow-md">
                      {winner.totalCount}회 선정
                    </div>
                    <div className="w-12 h-12 bg-yellow-400 rounded-full flex items-center justify-center text-black mb-4 shadow-lg">
                      <Star size={24} fill="currentColor" />
                    </div>
                    <p className="text-yellow-400 font-black text-base mb-1 uppercase tracking-tighter">{winner.award_name}</p>
                    <h4 className="text-2xl font-black text-white">{winner.student_name} <span className="text-gray-500 text-sm font-bold">학생</span></h4>
                  </div>
                ))
              ) : (
                <div className="col-span-3 py-6 text-gray-500 font-bold text-lg">
                  새로운 주인공을 기다리고 있습니다!
                </div>
              )}
            </div>
          </div>
          
          <button 
            onClick={() => router.push(`/dashboard/student/class-space/${id}/hall-of-fame`)}
            className="mt-8 md:mt-0 ml-0 md:ml-10 bg-white text-black px-10 py-5 rounded-[25px] font-black text-base hover:bg-yellow-400 transition-all active:scale-95 relative z-10 shadow-lg uppercase whitespace-nowrap"
          >
            전체 순위 확인
          </button>
        </div>

        {/* 3분할 메뉴 그리드 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12">
          {menus.map((menu) => (
            <div 
              key={menu.title}
              onClick={() => router.push(menu.path.startsWith('/') ? menu.path : `/dashboard/student/class-space/${id}/${menu.path}`)}
              // 👇 [수정] 맨 뒤에 `relative`를 추가해야 빨간 점 위치가 예쁘게 잡혀!
              className="bg-white p-9 rounded-[45px] shadow-sm border border-gray-100 cursor-pointer hover:border-black hover:shadow-md transition-all group relative"
            >
              {/* 👇 [추가] '학급 공지' 메뉴이면서 새 공지가 있을 때 깜빡이는 빨간 점 띄우기 */}
              {menu.title === '학급 공지' && hasNewNotice && (
                <div className="absolute top-8 right-8 w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow-md animate-pulse" />
              )}
              
              <div className={`w-16 h-16 ${menu.color} rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform`}>
                {menu.icon}
              </div>
              <h4 className="text-xl font-black mb-2 text-black">{menu.title}</h4>
              <p className="text-sm text-gray-400 font-bold leading-tight">{menu.desc}</p>
            </div>
          ))}
        </div>

        {/* 하단 섹션: 프로그램과 피드 미리보기 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white p-10 rounded-[45px] shadow-sm border border-gray-100 text-black">
            <h3 className="text-xl font-black mb-6 flex items-center gap-2">
              <PlayCircle size={24} className="text-sci-blue" /> 이번 시간 학습 프로그램
            </h3>
            
            <div className="grid grid-cols-1 gap-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {assignedPrograms.length > 0 ? assignedPrograms.map((prog) => (
                <div 
                  key={prog.programs.id} 
                  onClick={() => prog.programs.path_url ? router.push(prog.programs.path_url) : alert('아직 준비 중인 프로그램입니다.')}
                  className="bg-white border border-gray-100 rounded-[35px] overflow-hidden shadow-sm hover:shadow-xl transition-all group cursor-pointer flex flex-col relative"
                >
                  {/* 썸네일 이미지 영역 */}
                  <div className="w-full h-36 bg-gray-100 relative overflow-hidden">
                    {prog.programs.thumbnail_url ? (
                      <img src={prog.programs.thumbnail_url} alt={prog.programs.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300 bg-gray-50"><ImageIcon size={40} opacity={0.5} /></div>
                    )}
                  </div>
                  
                  {/* 텍스트 정보 영역 */}
                  <div className="p-6 flex flex-col flex-1 bg-white relative z-0">
                    <span className="text-sci-blue/70 font-black text-[10px] uppercase tracking-widest mb-2">
                      {prog.programs.subject || '공통'}
                    </span>
                    <h4 className="text-xl font-black mb-2 text-gray-800 group-hover:text-sci-blue transition-colors line-clamp-1">{prog.programs.title}</h4>
                    <p className="text-gray-500 text-sm font-bold leading-relaxed line-clamp-2">
                      {prog.programs.description || '프로그램 설명이 없습니다.'}
                    </p>
                  </div>
                </div>
              )) : <div className="py-12 text-center border-2 border-dashed border-gray-100 text-gray-300 rounded-[30px] font-black uppercase text-base">배정 프로그램 없음</div>}
            </div>
          </div>

          <div className="bg-white p-10 rounded-[45px] shadow-sm border border-gray-100 text-black font-black">
             <div className="flex justify-between items-center mb-10">
               <h3 className="text-xl font-black flex items-center gap-2">
                 <ImageIcon size={24} className="text-sci-blue" /> 최근 활동
               </h3>
               <button onClick={() => router.push(`/dashboard/student/class-space/${id}/activities`)} className="text-sm font-black text-gray-400 hover:text-black uppercase tracking-widest">전체 보기 +</button>
             </div>
             <div className="grid grid-cols-2 gap-4">
               {[1, 2].map(i => (
                 <div key={i} className="aspect-video bg-gray-50 rounded-[35px] border-2 border-dashed border-gray-100 flex items-center justify-center group cursor-pointer hover:bg-white hover:border-sci-blue transition-all">
                   <span className="text-gray-300 font-black text-sm uppercase text-center px-4 group-hover:text-sci-blue">공유 사진 없음</span>
                 </div>
               ))}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}