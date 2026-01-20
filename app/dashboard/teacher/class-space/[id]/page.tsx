'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Trophy, MessageCircle, Megaphone, Image as ImageIcon, ArrowLeft, Settings, Users, PlayCircle, XCircle } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function TeacherClassDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [className, setClassName] = useState('학급 정보 로딩 중...');
  const [memberCount, setMemberCount] = useState(0);
  const [inviteCode, setInviteCode] = useState('');
  const [assignedPrograms, setAssignedPrograms] = useState<any[]>([]);

  useEffect(() => {
    fetchClassDetail();
    fetchAssignedPrograms();
  }, [id]);

  const fetchClassDetail = async () => {
    // 학급 이름, 참여 인원, 초대 코드를 한 번에 가져오기
    const { data, error }: any = await supabase
      .from('classrooms')
      .select('name, invite_code, classroom_members(count)')
      .eq('id', id)
      .single();

    if (data) {
      setClassName(data.name);
      setInviteCode(data.invite_code);
      setMemberCount(data.classroom_members[0]?.count || 0);
    }
  };

  // 프로그램 배정 취소 함수
const fetchAssignedPrograms = async () => {
    const { data } = await supabase
      .from('class_programs')
      .select(`
        assigned_at,
        programs (
          id,
          title
        )
      `)
      .eq('classroom_id', id)
      .order('assigned_at', { ascending: false });
    if (data) setAssignedPrograms(data);
  };

  const unassignProgram = async (programId: string) => {
    if (!confirm('학급 배정을 취소하시겠습니까?')) return;
    
    // 복합키(classroom_id + program_id)를 조건으로 삭제
    const { error } = await supabase
      .from('class_programs')
      .delete()
      .eq('classroom_id', id)
      .eq('program_id', programId);

    if (!error) {
      alert('배정이 취소되었습니다.');
      fetchAssignedPrograms();
    }  else {
      alert('취소 중 오류가 발생했습니다.');
    }
  };

  const adminMenus = [
    { title: '명예의 전당 관리', desc: '우수 학생 선정 및 배지 현황', icon: <Trophy size={28} />, color: 'bg-yellow-50 text-yellow-600', path: 'hall-of-fame' },
    { title: '활동 게시판 관리', desc: '수업 섹션 생성 및 게시물 관리', icon: <ImageIcon size={28} />, color: 'bg-blue-50 text-blue-600', path: 'activities' },
    { title: '학급 공지 작성', desc: '중요 공지사항 등록 및 수정', icon: <Megaphone size={28} />, color: 'bg-purple-50 text-purple-600', path: 'notices' },
    { title: '질문 답변 (질의응답)', desc: '학생 질문 확인 및 답변 달기', icon: <MessageCircle size={28} />, color: 'bg-green-50 text-green-600', path: 'qa' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* 상단 네비게이션 */}
        <button 
          onClick={() => router.push('/dashboard/teacher/class-management')} 
          className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-8 transition-all"
        >
          <ArrowLeft size={18} /> 전체 학급 목록으로 돌아가기
        </button>

        {/* 학급 요약 정보 헤더 */}
        <div className="bg-white p-10 rounded-[45px] shadow-sm border border-gray-100 mb-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 bg-black text-white text-[10px] font-black rounded-full uppercase tracking-widest">교사 모드</span>
              <h1 className="text-4xl font-black tracking-tighter uppercase">{className}</h1>
            </div>
            <div className="flex items-center gap-4 text-gray-500 font-bold">
              <span className="flex items-center gap-1 text-sm"><Users size={16} /> 참여 학생: {memberCount}명</span>
              <span className="text-gray-200">|</span>
              <span className="text-sm">초대 코드: <span className="text-black font-black uppercase tracking-wider">{inviteCode || '...'}</span></span>
            </div>
          </div>
          <button className="p-4 bg-gray-50 rounded-2xl hover:bg-black hover:text-white transition-all">
            <Settings size={24} />
          </button>
        </div>

        {/* [배정된 학습 프로그램 관리] 섹션 추가 */}
<div className="mb-12">
  <h3 className="text-xl font-black mb-6 flex items-center gap-2 text-black">
    <PlayCircle size={24} className="text-sci-blue" /> 학급 배정 학습 프로그램
  </h3>
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {assignedPrograms.length > 0 ? assignedPrograms.map((prog) => (
      <div 
        key={prog.programs.id} // prog.id 대신 조인된 프로그램의 id 사용
        className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm flex justify-between items-center group transition-all"
      >
        {/* 제목 표시 부분 수정 */}
        <span className="font-black text-black group-hover:text-sci-blue transition-colors">
          {prog.programs?.title}
        </span>
        <button 
          onClick={() => unassignProgram(prog.programs.id)} // unassignProgram 호출 부분 수정
          className="text-gray-200 hover:text-red-500 transition-colors"
          title="배정 취소"
        >
          <XCircle size={24} />
        </button>
      </div>
    )) : (
      <div className="col-span-full py-12 bg-white rounded-[40px] text-center border-2 border-dashed border-gray-100 text-gray-300 font-bold uppercase tracking-widest text-xs">
        배정된 학습 프로그램이 없습니다.
      </div>
    )}
  </div>
</div>

        {/* 관리 메뉴 그리드 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {adminMenus.map((menu) => (
            <div 
              key={menu.path}
              onClick={() => router.push(`/dashboard/teacher/class/${id}/${menu.path}`)}
              className="bg-white p-8 rounded-[40px] shadow-sm border border-gray-100 cursor-pointer hover:border-black hover:shadow-md transition-all group"
            >
              <div className={`w-14 h-14 ${menu.color} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                {menu.icon}
              </div>
              <h4 className="text-xl font-black mb-2">{menu.title}</h4>
              <p className="text-sm text-gray-400 font-bold leading-tight">{menu.desc}</p>
            </div>
          ))}
        </div>

        {/* 하단 퀵 관리 섹션 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white p-10 rounded-[45px] shadow-sm border border-gray-100">
            <h3 className="text-lg font-black mb-6 flex items-center gap-2">
              <MessageCircle size={20} className="text-green-600" /> 답변 대기 질문
            </h3>
            <div className="py-16 text-center text-gray-300 font-bold border-2 border-dashed border-gray-50 rounded-[30px]">
              새로운 질문이 없습니다.
            </div>
          </div>
          
          <div className="bg-black p-10 rounded-[45px] shadow-2xl text-white">
            <h3 className="text-lg font-black mb-6 flex items-center gap-2">
              <Trophy size={20} className="text-yellow-400" /> 이달의 탐구왕 설정
            </h3>
            <p className="text-gray-400 font-bold text-sm mb-8 leading-relaxed">
              학생들의 배지 획득량과 활동 점수를 기반으로 상단에 고정될 대표 학생을 선정하세요.
            </p>
            <button 
              onClick={() => router.push(`/dashboard/teacher/class/${id}/hall-of-fame`)}
              className="w-full py-4 bg-white text-black rounded-2xl font-black text-sm uppercase hover:bg-yellow-400 transition-all active:scale-95"
            >
              우수 학생 관리하기
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}