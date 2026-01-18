'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, School, ArrowRight, ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function StudentClassLobby() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [joinedClasses, setJoinedClasses] = useState<any[]>([]);
  const [userName, setUserName] = useState('');

  useEffect(() => {
    fetchJoinedClasses();
  }, []);

  const fetchJoinedClasses = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const userId = session.user.id;

      // 내 이름과 내가 멤버로 속한 반의 정보 가져오기
      const { data, error } = await supabase
        .from('classroom_members')
        .select(`
          classroom_id,
          classrooms (
            id,
            name,
            description,
            profiles:teacher_id (full_name)
          )
        `)
        .eq('student_id', userId);

      // 사용자 이름 따로 설정
      const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', userId).single();
      if (profile) setUserName(profile.full_name);

      if (data) {
        setJoinedClasses(data.map((item: any) => item.classrooms));
      }
    } catch (error) {
      console.error('학급 목록 로드 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-5xl mx-auto">
        
        {/* 헤더 섹션 */}
        <div className="flex justify-between items-end mb-12">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase mb-3">나의 학습 공간</h1>
            <p className="text-gray-600 font-bold text-lg">{userName} 님이 참여 중인 학급입니다.</p>
          </div>
          <button 
            onClick={() => router.push('/dashboard/student/join-class')}
            className="flex items-center gap-2 bg-black text-white px-8 py-4 rounded-3xl font-black text-sm hover:bg-sci-blue transition-all active:scale-95 shadow-lg shadow-black/10"
          >
            <Plus size={18} /> 새로운 반 참가하기
          </button>
        </div>

        {loading ? (
          <div className="py-20 text-center font-bold text-gray-400 animate-pulse font-sans">학급 목록을 분석 중입니다...</div>
        ) : joinedClasses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {joinedClasses.map((cls) => (
              <div 
                key={cls.id}
                onClick={() => router.push(`/dashboard/student/class-space/${cls.id}`)}
                className="group bg-white p-10 rounded-[45px] shadow-sm border border-gray-100 cursor-pointer hover:shadow-xl hover:border-black transition-all"
              >
                <div className="flex justify-between items-start mb-8">
                  <div className="p-5 bg-gray-50 rounded-[25px] group-hover:bg-black group-hover:text-white transition-all">
                    <School size={32} />
                  </div>
                  <div className="w-10 h-10 rounded-full border border-gray-100 flex items-center justify-center group-hover:bg-black group-hover:text-white transition-all">
                    <ArrowRight size={20} />
                  </div>
                </div>
                <h3 className="text-2xl font-black mb-3 font-sans tracking-tight">{cls.name}</h3>
                <p className="text-gray-400 font-bold text-base mb-8 line-clamp-1 font-sans">{cls.description || '반 소개 정보가 없습니다.'}</p>
                <div className="pt-6 border-t border-gray-50 flex justify-between items-center">
                  <span className="text-xs font-black text-gray-300 uppercase tracking-widest">Instructor</span>
                  <span className="text-base font-black font-sans text-gray-800">{cls.profiles?.full_name} 선생님</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white p-20 rounded-[45px] text-center border-2 border-dashed border-gray-100">
            <p className="text-gray-400 font-bold text-lg mb-6 font-sans">아직 참여 중인 학급이 없습니다.<br/>선생님께 받은 코드로 입장을 시작해보세요!</p>
          </div>
        )}
      </div>
    </div>
  );
}