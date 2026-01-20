'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAdminDashboardStats } from '@/lib/api';
import { LayoutGrid, MessageSquare, PlusCircle, Bell, Users, MousePointer2, ChevronRight, ArrowLeft } from 'lucide-react';

export default function AdminDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pendingInquiries: 0,
    totalStudents: 0,
    monthNewStudents: 0,
    totalAccess: 0,
    monthAccess: 0
  });

  useEffect(() => {
    async function loadStats() {
      try {
        const data = await getAdminDashboardStats();
        setStats(data);
      } catch (error) {
        console.error("통계 로드 실패:", error);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center font-sans">
      <div className="w-10 h-10 border-4 border-gray-200 border-t-black rounded-full animate-spin mb-4"></div>
      {/* Edit 페이지의 설명글 크기(text-lg)에 맞춤 */}
      <p className="font-bold text-gray-400 text-lg">데이터 분석 중...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* 헤더: Edit 페이지 제목(text-4xl) 크기에 맞춤 */}
        <div className="flex justify-between items-end mb-10">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase mb-2 text-black">관리자 센터</h1>
            <p className="text-gray-500 font-bold text-lg">서비스 운영 현황 및 실시간 통계 리포트입니다.</p>
          </div>
        </div>

        {/* 상단 통계 그리드: 너무 컸던 글씨들 축소 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <StatCard 
            title="답변 대기 문의" 
            value={stats.pendingInquiries} 
            unit="건" 
            color="bg-sci-blue" 
            isMain
          />
          <StatCard 
            title="누적 가입자" 
            value={stats.totalStudents} 
            unit="명" 
            subText={`이번 달 +${stats.monthNewStudents}`} 
            icon={<Users className="w-5 h-5" />}
          />
          <StatCard 
            title="누적 접속수" 
            value={stats.totalAccess} 
            unit="회" 
            subText={`이번 달 ${stats.monthAccess}`} 
            icon={<MousePointer2 className="w-5 h-5" />}
          />
          {/* 시스템 상태 카드 */}
          <div className="bg-white p-6 rounded-[35px] border-2 border-gray-100 flex flex-col justify-center items-center text-center">
            <p className="text-sm font-black text-gray-400 uppercase mb-2 tracking-widest">시스템 상태</p>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse"></div>
              {/* Edit 페이지의 중단원 선택 글씨(text-sm~text-base) 수준 */}
              <span className="font-black text-black text-base uppercase">정상 작동 중</span>
            </div>
          </div>
        </div>

        {/* 바로가기 메뉴: 텍스트 내용 유지하며 크기 최적화 */}
        <h3 className="text-sm font-black text-gray-400 uppercase mb-6 ml-2 tracking-widest">관리 퀵 메뉴</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <MenuCard 
            title="프로그램 관리" 
            desc="실험 프로그램 리스트 확인, 수정 및 삭제" 
            icon={<LayoutGrid />} 
            onClick={() => router.push('/admin/programs')} 
          />
          <MenuCard 
            title="문의 답변 등록" 
            desc="학생들의 질문에 실시간 답변 작성" 
            icon={<MessageSquare />} 
            onClick={() => router.push('/admin/support')} 
          />
          <MenuCard 
            title="공지사항 관리" 
            desc="전체 공지사항 및 시스템 알림 등록" 
            icon={<Bell />} 
            onClick={() => router.push('/admin/notices')} 
          />
          <MenuCard 
            title="신규 콘텐츠 등록" 
            desc="새로운 실험 프로그램을 데이터베이스에 추가" 
            icon={<PlusCircle />} 
            onClick={() => router.push('/admin/programs/new')} 
          />
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, unit, subText, color = "bg-white", isMain = false, icon }: any) {
  return (
    <div className={`${color} p-8 rounded-[40px] ${isMain ? 'text-white shadow-xl shadow-blue-100' : 'text-black border-2 border-gray-100'} relative overflow-hidden`}>
      {/* 라벨 크기: text-sm */}
      <p className={`text-sm font-black uppercase mb-3 tracking-widest ${isMain ? 'opacity-70' : 'text-gray-400'}`}>{title}</p>
      <div className="flex items-baseline gap-1 mb-2">
        {/* 수치 크기: text-4xl (Edit 페이지 제목 크기와 동일) */}
        <h3 className="text-4xl font-black tracking-tighter italic">{value}</h3>
        <span className="text-base font-bold">{unit}</span>
      </div>
      <p className={`text-sm font-bold ${isMain ? 'opacity-80' : 'text-sci-blue'}`}>{subText}</p>
      {icon && <div className="absolute right-6 top-8 opacity-10 scale-125">{icon}</div>}
    </div>
  );
}

function MenuCard({ title, desc, icon, onClick }: any) {
  return (
    <div 
      onClick={onClick} 
      className="bg-white p-8 rounded-[45px] border-2 border-transparent shadow-sm hover:shadow-xl hover:border-black cursor-pointer transition-all flex items-center gap-8 group"
    >
      <div className="w-16 h-16 bg-gray-50 rounded-[20px] flex items-center justify-center text-gray-400 group-hover:bg-black group-hover:text-white transition-all transform group-hover:scale-110">
        {React.cloneElement(icon as React.ReactElement<any>, { size: 28 })}
      </div>
      <div className="flex-1">
        {/* 제목 크기: text-xl (Edit 페이지 본문 강조 수준) */}
        <h4 className="font-black text-black uppercase text-xl mb-1">{title}</h4>
        {/* 설명 크기: text-base (Edit 페이지 기본 폰트 수준) */}
        <p className="text-base text-gray-400 font-bold">{desc}</p>
      </div>
      <ChevronRight className="w-6 h-6 text-gray-200 group-hover:text-black transition-colors" />
    </div>
  );
}