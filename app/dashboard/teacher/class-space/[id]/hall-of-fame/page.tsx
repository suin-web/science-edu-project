'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Trophy, ArrowLeft, Star, Award, Crown, XCircle, History, User } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function TeacherHallOfFameManagement() {
  const { id } = useParams();
  const router = useRouter();
  const [students, setStudents] = useState<any[]>([]);
  const [awardName, setAwardName] = useState('이달의 탐구왕'); 
  const [loading, setLoading] = useState(false);
  const [currentWinners, setCurrentWinners] = useState<any[]>([]); 
  const [history, setHistory] = useState<any[]>([]); 

  useEffect(() => {
    fetchClassData();
    fetchHallOfFameData();
  }, [id]);

  const fetchHallOfFameData = async () => {
    const { data } = await supabase
      .from('hall_of_fame')
      .select('*')
      .eq('classroom_id', id)
      .order('created_at', { ascending: false });
    
    if (data) {
      setCurrentWinners(data.filter((item: any) => item.is_active === true).slice(0, 3));
      setHistory(data);
    }
  };

  const fetchClassData = async () => {
    // 학생 정보와 함께 전체 hall_of_fame 기록을 한 번 더 조인하거나 필터링해서 가져옴
    const { data: memberData } = await supabase
      .from('classroom_members')
      .select(`
        student_id,
        profiles:student_id (full_name),
        student_badges:student_id (count)
      `)
      .eq('classroom_id', id);

    const { data: allAwards } = await supabase
      .from('hall_of_fame')
      .select('student_id, award_name')
      .eq('classroom_id', id);

    if (memberData) {
      const sorted = memberData.map((m: any) => {
        // 해당 학생이 받은 모든 상 이름 추출
        const myAwards = allAwards?.filter(a => a.student_id === m.student_id).map(a => a.award_name) || [];
        return {
          id: m.student_id,
          name: m.profiles.full_name,
          badgeCount: m.student_badges?.[0]?.count || 0,
          awards: myAwards, // 수상 이력 배열
          awardCount: myAwards.length // 총 수상 횟수
        };
      }).sort((a, b) => b.badgeCount - a.badgeCount);
      setStudents(sorted);
    }
  };

  const submitHallOfFame = async (student: any) => {
    if (currentWinners.length >= 3) {
      alert('메인 노출은 최대 3명까지 가능합니다.');
      return;
    }
    setLoading(true);
    const { error } = await supabase
      .from('hall_of_fame')
      .insert([{
        classroom_id: id,
        student_id: student.id,
        student_name: student.name,
        award_name: awardName,
        is_active: true 
      }]);

    if (!error) {
      alert(`${student.name} 학생을 선정했습니다.`);
      fetchHallOfFameData();
      fetchClassData(); // 횟수 갱신을 위해 재로드
    }
    setLoading(false);
  };

  const deactivateWinner = async (recordId: string) => {
    if (!confirm('메인 화면에서 내리시겠습니까?')) return;
    const { error } = await supabase.from('hall_of_fame').update({ is_active: false }).eq('id', recordId);
    if (!error) fetchHallOfFameData();
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-5xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-8 transition-all">
          <ArrowLeft size={20} /> 뒤로 가기
        </button>

        {/* 헤더 섹션 */}
        <div className="bg-black p-10 rounded-[45px] shadow-2xl text-white mb-10 relative overflow-hidden border border-yellow-500/20">
          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-16 h-16 bg-yellow-400 rounded-2xl flex items-center justify-center text-black shadow-lg">
                <Trophy size={32} />
              </div>
              <h1 className="text-3xl font-black tracking-tighter">명예의 전당 관리</h1>
            </div>
            <div className="max-w-md bg-white/5 p-6 rounded-[30px] border border-white/10">
              <label className="text-sm font-black text-yellow-400 mb-3 block">새로 수여할 상의 이름</label>
              <input 
                type="text" value={awardName}
                onChange={(e) => setAwardName(e.target.value)}
                className="w-full bg-transparent border-b-2 border-yellow-400/50 py-2 outline-none font-black text-2xl focus:border-yellow-400 transition-all text-white"
              />
            </div>
          </div>
        </div>

        {/* 1. 현재 메인 노출 학생 */}
        <div className="mb-12">
          <h3 className="text-xl font-black mb-6 px-4 flex items-center gap-2 text-black">
            <Star size={20} className="text-yellow-500" /> 현재 메인 노출 중 ({currentWinners.length}/3)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {currentWinners.map((winner) => (
              <div key={winner.id} className="bg-white p-8 rounded-[40px] border-2 border-yellow-400 shadow-xl relative">
                <button onClick={() => deactivateWinner(winner.id)} className="absolute top-6 right-6 text-gray-300 hover:text-red-500 transition-all"><XCircle size={24} /></button>
                <div className="flex flex-col items-center text-center">
                  <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center text-yellow-600 mb-4"><User size={32} /></div>
                  <p className="text-sm font-black text-yellow-600 mb-1">{winner.award_name}</p>
                  <h4 className="text-2xl font-black text-black">{winner.student_name}</h4>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. 학생 목록 (수상 이력 포함) */}
        <div className="mb-12">
          <h3 className="text-xl font-black mb-6 px-4 flex items-center gap-2">
            <Award size={20} className="text-gray-400" /> 전체 학생 및 수상 이력
          </h3>
          <div className="space-y-4">
            {students.map((student, index) => (
              <div key={student.id} className="bg-white p-6 rounded-[35px] border border-gray-100 flex flex-col gap-4 hover:border-black transition-all">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-6">
                    <span className={`text-2xl font-black italic w-10 ${index < 3 ? 'text-yellow-400' : 'text-gray-200'}`}>{index + 1}</span>
                    <div>
                      <span className="font-black text-xl text-black">{student.name}</span>
                      <p className="text-sm font-bold text-gray-400">뱃지 {student.badgeCount}개 | 총 수상 {student.awardCount}회</p>
                    </div>
                  </div>
                  <button onClick={() => submitHallOfFame(student)} className="px-8 py-4 bg-black text-white rounded-2xl font-black text-sm hover:bg-yellow-400 hover:text-black transition-all shadow-lg">선정하기</button>
                </div>
                {/* 수상 이력 나열 */}
                {student.awards.length > 0 && (
                  <div className="flex flex-wrap gap-2 px-10">
                    {student.awards.map((a: string, i: number) => (
                      <span key={i} className="text-[11px] bg-gray-50 text-gray-500 px-3 py-1 rounded-full font-bold border border-gray-100 tracking-tight">#{a}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}