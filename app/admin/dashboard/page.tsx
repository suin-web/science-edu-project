'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAdminDashboardStats } from '@/lib/api';
import { LayoutGrid, MessageSquare, PlusCircle, Bell, Users, MousePointer2, ChevronRight } from 'lucide-react';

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

  return (
    <div className="min-h-screen bg-[#F8F9FA] pt-24 pb-12 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-end mb-10">
          <div>
            <h1 className="text-4xl font-black italic tracking-tighter text-black uppercase">Admin Hub</h1>
            <p className="text-gray-500 font-bold mt-2 uppercase tracking-widest text-[10px]">Management & Real-time Analytics</p>
          </div>
        </div>

        {/* 상단 통계 그리드 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {/* 문의 대기 */}
          <StatCard 
            title="답변 대기 문의" 
            value={stats.pendingInquiries} 
            unit="건" 
            subText="빠른 답변이 필요합니다" 
            color="bg-sci-blue" 
            isMain
          />
          {/* 가입자 통계 */}
          <StatCard 
            title="누적 가입자" 
            value={stats.totalStudents} 
            unit="명" 
            subText={`최근 한달 +${stats.monthNewStudents}`} 
            icon={<Users className="w-5 h-5" />}
          />
          {/* 접속자 통계 */}
          <StatCard 
            title="누적 접속수" 
            value={stats.totalAccess} 
            unit="회" 
            subText={`최근 한달 ${stats.monthAccess}`} 
            icon={<MousePointer2 className="w-5 h-5" />}
          />
          {/* 추가 정보 (예시: 시스템 상태) */}
          <div className="bg-white p-6 rounded-[35px] border-2 border-gray-100 flex flex-col justify-center items-center text-center">
            <p className="text-[10px] font-black text-gray-400 uppercase mb-1">System Status</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="font-black text-black text-sm uppercase">Operational</span>
            </div>
          </div>
        </div>

        {/* 바로가기 메뉴 */}
        <h3 className="text-xs font-black text-gray-400 uppercase mb-4 ml-2 tracking-widest">Quick Menu</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <MenuCard 
            title="Program Management" 
            desc="실험 프로그램 리스트 확인, 수정 및 삭제" 
            icon={<LayoutGrid />} 
            onClick={() => router.push('/admin/programs')} 
          />
          <MenuCard 
            title="Answer Inquiries" 
            desc="학생들의 질문에 답변 등록" 
            icon={<MessageSquare />} 
            onClick={() => router.push('/support')} 
          />
          <MenuCard 
            title="Post Notice" 
            desc="공지사항 및 시스템 알림 관리" 
            icon={<Bell />} 
            onClick={() => router.push('/notices')} 
          />
          <MenuCard 
            title="Create New" 
            desc="새로운 실험 콘텐츠 즉시 업로드" 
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
    <div className={`${color} p-7 rounded-[35px] ${isMain ? 'text-white shadow-xl shadow-blue-100' : 'text-black border-2 border-gray-100'} relative overflow-hidden`}>
      <p className={`text-[10px] font-black uppercase mb-2 ${isMain ? 'opacity-70' : 'text-gray-400'}`}>{title}</p>
      <div className="flex items-baseline gap-1 mb-1">
        <h3 className="text-4xl font-black tracking-tighter">{value}</h3>
        <span className="text-sm font-bold">{unit}</span>
      </div>
      <p className={`text-[10px] font-bold ${isMain ? 'opacity-80' : 'text-sci-blue'}`}>{subText}</p>
      {icon && <div className="absolute right-6 top-7 opacity-10">{icon}</div>}
    </div>
  );
}

function MenuCard({ title, desc, icon, onClick }: any) {
  return (
    <div onClick={onClick} className="bg-white p-6 rounded-[30px] border-2 border-transparent hover:border-black cursor-pointer transition-all flex items-center gap-6 group">
      <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 group-hover:bg-black group-hover:text-white transition-all">
        {icon}
      </div>
      <div className="flex-1">
        <h4 className="font-black text-black uppercase text-sm">{title}</h4>
        <p className="text-[11px] text-gray-400 font-bold">{desc}</p>
      </div>
      <ChevronRight className="w-5 h-5 text-gray-200 group-hover:text-black" />
    </div>
  );
}