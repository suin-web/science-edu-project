'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Trophy, MessageCircle, Megaphone, Image as ImageIcon, ArrowLeft, Settings, Users, PlayCircle, XCircle, Star, Crown } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function TeacherClassDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [className, setClassName] = useState('학급 정보 로딩 중...');
  const [memberCount, setMemberCount] = useState(0);
  const [inviteCode, setInviteCode] = useState('');
  const [assignedPrograms, setAssignedPrograms] = useState<any[]>([]);
  const [hallOfFameList, setHallOfFameList] = useState<any[]>([]); // 최대 3명 목록

  useEffect(() => {
    fetchClassDetail();
    fetchAssignedPrograms();
    fetchHallOfFame();
  }, [id]);

  const fetchClassDetail = async () => {
    const { data }: any = await supabase
      .from('classrooms')
      .select('name, invite_code, classroom_members(count)')
      .eq('id', id)
      .maybeSingle();

    if (data) {
      setClassName(data.name);
      setInviteCode(data.invite_code);
      setMemberCount(data.classroom_members[0]?.count || 0);
    }
  };

  const fetchHallOfFame = async () => {
// 1. 필터 추가: .eq('is_active', true) 
    const { data } = await supabase
      .from('hall_of_fame')
      .select('award_name, student_name, student_id')
      .eq('classroom_id', id)
      .eq('is_active', true) // <-- 이 줄이 추가되어 '해제'된 학생은 제외돼!
      .order('created_at', { ascending: false })
      .limit(3);

    if (data) {
      // 2. 각 학생별 전체 누적 선정 횟수 계산
      const updatedList = await Promise.all(data.map(async (winner) => {
        const { count } = await supabase
          .from('hall_of_fame')
          .select('*', { count: 'exact', head: true })
          .eq('student_id', winner.student_id)
          .eq('classroom_id', id); // 누적 기록은 is_active와 상관없이 전체 카운트
        
        return { ...winner, totalCount: count || 0 };
      }));
      setHallOfFameList(updatedList);
    }
  };

const fetchAssignedPrograms = async () => {
    const { data } = await supabase
      .from('class_programs')
      .select(`assigned_at, programs (id, title, thumbnail_url, subject, description, path_url)`) 
      .eq('classroom_id', id)
      .order('assigned_at', { ascending: false });
    if (data) setAssignedPrograms(data);
  };

  const unassignProgram = async (programId: string) => {
    if (!confirm('학급 배정을 취소하시겠습니까?')) return;
    const { error } = await supabase
      .from('class_programs')
      .delete()
      .eq('classroom_id', id)
      .eq('program_id', programId);
    if (!error) fetchAssignedPrograms();
  };

  const adminMenus = [
    { title: '활동 게시판 관리', desc: '수업 섹션 생성 및 게시물 관리', icon: <ImageIcon size={28} />, color: 'bg-blue-50 text-blue-600', path: `/dashboard/teacher/class-space/${id}/activities` },
    { title: '학급 공지사항', desc: '중요 공지사항 등록 및 수정', icon: <Megaphone size={28} />, color: 'bg-purple-50 text-purple-600', path: `/notices?id=${id}&tab=class` },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* 네비게이션 */}
        <button onClick={() => router.push('/dashboard/teacher/class-space')} className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-8 transition-all">
          <ArrowLeft size={20} /> 전체 학급 목록으로 돌아가기
        </button>

        {/* 학급 요약 헤더 */}
        <div className="bg-white p-10 rounded-[45px] shadow-sm border border-gray-100 mb-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 bg-black text-white text-sm font-black rounded-full uppercase tracking-widest">교사 모드</span>
              <h1 className="text-4xl font-black tracking-tighter uppercase">{className}</h1>
            </div>
            <div className="flex items-center gap-4 text-gray-500 font-bold">
              <span className="flex items-center gap-1 text-base"><Users size={18} /> 참여 학생: {memberCount}명</span>
              <span className="text-gray-200">|</span>
              <span className="text-base">초대 코드: <span className="text-black font-black uppercase tracking-wider">{inviteCode || '...'}</span></span>
            </div>
          </div>
          <button 
            onClick={() => router.push(`/dashboard/not-yet`)}
            className="flex-1 md:flex-none p-4 bg-gray-50 text-gray-400 rounded-2xl hover:bg-black hover:text-white transition-all"
            title="학급 설정"
          >
          <Settings size={20} />
          </button>
        </div>

        {/* 🏆 [웅장함 + 블랙 테마] 명예의 전당 섹션 (최대 3명) */}
        <div className="bg-black p-10 rounded-[45px] shadow-2xl text-white mb-12 relative overflow-hidden border border-yellow-500/20">
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex-1 w-full">
              <h3 className="text-yellow-400 font-black text-sm uppercase tracking-widest mb-6 flex items-center gap-2">
                <Crown size={20} fill="currentColor" /> 명예의 전당 챔피언
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {hallOfFameList.length > 0 ? (
                  hallOfFameList.map((winner, index) => (
                    <div key={index} className="bg-white/5 border border-white/10 p-6 rounded-[30px] flex flex-col items-center text-center">
                      <div className="w-12 h-12 bg-yellow-400 rounded-full flex items-center justify-center text-black mb-4 shadow-lg shadow-yellow-400/20">
                        <Star size={24} fill="currentColor" />
                      </div>
                      <p className="text-yellow-400 font-black text-sm mb-1 uppercase">{winner.award_name}</p>
                      <h4 className="text-2xl font-black text-white">{winner.student_name} <span className="text-gray-500 text-sm font-bold">학생</span></h4>
                    </div>
                  ))
                ) : (
                  <div className="col-span-3 py-6 text-gray-500 font-bold text-lg italic">
                    새로운 주인공을 기다리고 있습니다!
                  </div>
                )}
              </div>
            </div>

            <button 
              onClick={() => router.push(`/dashboard/teacher/class-space/${id}/hall-of-fame`)}
              className="px-10 py-5 bg-white text-black rounded-3xl font-black text-base hover:bg-yellow-400 transition-all active:scale-95 shadow-lg uppercase"
            >
              우수 학생 관리
            </button>
          </div>
          
          <Trophy size={200} className="absolute right-[-40px] bottom-[-40px] opacity-10 rotate-12 pointer-events-none text-white" />
        </div>

        {/* 학급 프로그램 */}
        <div className="mb-12">
          <h3 className="text-xl font-black mb-6 flex items-center gap-2 text-black text-base">
            <PlayCircle size={24} className="text-blue-600" /> 학급 배정 학습 프로그램
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {assignedPrograms.length > 0 ? assignedPrograms.map((prog) => (
              // 👇 카드 전체를 클릭 가능하게 만들고 cursor-pointer 추가, onClick 이벤트 설정
              <div 
                key={prog.programs.id} 
                onClick={() => prog.programs.path_url ? router.push(prog.programs.path_url) : alert('아직 준비 중인 프로그램입니다.')}
                className="bg-white border border-gray-100 rounded-[35px] overflow-hidden shadow-sm hover:shadow-xl transition-all group cursor-pointer flex flex-col h-full relative"
              >
                {/* 우측 상단 배정 취소 버튼 (절대 위치로 띄움) */}
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    unassignProgram(prog.programs.id);
                  }} 
                  className="absolute top-4 right-4 z-10 p-2 bg-white/80 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors shadow-sm backdrop-blur-sm" 
                  title="배정 취소"
                >
                  <XCircle size={24} />
                </button>

                {/* 썸네일 이미지 영역 */}
                <div className="w-full h-40 bg-gray-100 relative overflow-hidden">
                  {prog.programs.thumbnail_url ? (
                    <img src={prog.programs.thumbnail_url} alt={prog.programs.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300 bg-gray-50"><ImageIcon size={40} opacity={0.5} /></div>
                  )}
                </div>
                
                {/* 텍스트 정보 영역 */}
                <div className="p-6 flex flex-col flex-1 bg-white relative z-0">
                  <span className="text-blue-600/70 font-black text-[10px] uppercase tracking-widest mb-2">
                    {prog.programs.subject || '공통'}
                  </span>
                  <h4 className="text-xl font-black mb-2 text-gray-800 group-hover:text-blue-600 transition-colors line-clamp-1">{prog.programs.title}</h4>
                  <p className="text-gray-500 text-sm font-bold leading-relaxed line-clamp-2">
                    {prog.programs.description || '프로그램 설명이 없습니다.'}
                  </p>
                </div>
              </div>
            )) : <div className="col-span-full py-12 bg-white rounded-[40px] text-center border-2 border-dashed border-gray-100 text-gray-300 font-bold uppercase tracking-widest text-sm text-black">배정된 프로그램이 없습니다.</div>}
          </div>
        </div>

        {/* 하단 관리 메뉴 & 질의응답 레이아웃 */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {adminMenus.map((menu) => (
              <div key={menu.path} onClick={() => router.push(menu.path)} className="bg-white p-9 rounded-[45px] shadow-sm border border-gray-100 cursor-pointer hover:border-black transition-all group">
                <div className={`w-16 h-16 ${menu.color} rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform`}>{menu.icon}</div>
                <h4 className="text-xl font-black mb-2 text-black">{menu.title}</h4>
                <p className="text-sm text-gray-400 font-bold leading-tight">{menu.desc}</p>
              </div>
            ))}
          </div>

          <div onClick={() => router.push(`/dashboard/not-yet`)} className="bg-white p-9 rounded-[45px] shadow-sm border border-gray-100 cursor-pointer hover:border-black transition-all group text-black">
            <div className="w-16 h-16 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform"><MessageCircle size={28} /></div>
            <h4 className="text-xl font-black mb-2">질문 답변</h4>
            <p className="text-sm text-gray-400 font-bold leading-tight">학생 질문 확인 및 답변 달기</p>
          </div>

          <div className="bg-green-600 p-8 rounded-[40px] shadow-xl text-white flex flex-col justify-between">

            <h4 className="text-lg font-black flex items-center gap-2"><MessageCircle size={20} className="text-white" /> 답변 대기</h4>

            <div className="my-4 text-center text-green-200 font-bold border-2 border-dashed border-green-400 rounded-[20px] py-6 text-sm">새로운 질문이 없습니다.</div>

            <button onClick={() => router.push(`/dashboard/not-yet`)} className="w-full py-3 bg-white text-green-600 rounded-2xl font-black text-ms uppercase hover:bg-green-50 transition-all">질문함 가기</button>

          </div>
        </div>

      </div>
    </div>
  );
}