'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Trophy, ArrowLeft, Star, Medal, Crown } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function StudentHallOfFame() {
  const { id } = useParams();
  const router = useRouter();
  const [students, setStudents] = useState<any[]>([]);
  const [currentWinners, setCurrentWinners] = useState<any[]>([]); // 현재 선정된 3명 정보

  useEffect(() => {
    fetchRankingAndAwards();
    fetchCurrentWinners();
  }, [id]);

  // 1. 현재 게시 중(is_active)인 최신 우수 학생 3명 가져오기
  const fetchCurrentWinners = async () => {
    const { data } = await supabase
      .from('hall_of_fame')
      .select('award_name, student_name, student_id')
      .eq('classroom_id', id)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(3);
    
    if (data) {
      // 각 챔피언의 총 선정 횟수 계산
      const updatedWinners = await Promise.all(data.map(async (winner) => {
        const { count } = await supabase
          .from('hall_of_fame')
          .select('*', { count: 'exact', head: true })
          .eq('student_id', winner.student_id)
          .eq('classroom_id', id);
        return { ...winner, totalCount: count || 0 };
      }));
      setCurrentWinners(updatedWinners);
    }
  };

  // 2. 전체 랭킹 및 개인별 과거 수상 이력 가져오기
  const fetchRankingAndAwards = async () => {
    // 학생 기본 정보와 뱃지 수
    const { data: members } = await supabase
      .from('classroom_members')
      .select(`
        student_id,
        profiles:student_id (full_name),
        student_badges:student_id (count)
      `)
      .eq('classroom_id', id);

    // 전체 명예의 전당 기록 (과거 이력 추출용)
    const { data: allHistory } = await supabase
      .from('hall_of_fame')
      .select('student_id, award_name')
      .eq('classroom_id', id)
      .order('created_at', { ascending: false });

    if (members) {
      const sorted = members.map((m: any) => {
        // 이 학생이 받은 모든 상 이름 리스트
        const myHistory = allHistory?.filter(h => h.student_id === m.student_id).map(h => h.award_name) || [];
        return {
          id: m.student_id,
          name: m.profiles.full_name,
          badgeCount: m.student_badges?.[0]?.count || 0,
          history: myHistory
        };
      }).sort((a, b) => b.badgeCount - a.badgeCount);
      
      setStudents(sorted);
    }
  };

  return (
    <div className="min-h-screen bg-[#000] pt-28 pb-12 px-6 text-white font-sans">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-500 font-black hover:text-white mb-12 transition-all text-base">
          <ArrowLeft size={20} /> 이전으로
        </button>

        {/* 🏆 [상단] 현재 챔피언 섹션 (최대 3명 노출) */}
        {currentWinners.length > 0 && (
          <div className="mb-16 bg-gradient-to-b from-[#111] to-[#000] border border-yellow-500/30 rounded-[50px] p-10 shadow-[0_0_100px_rgba(250,204,21,0.1)] relative overflow-hidden">
            <h2 className="text-yellow-400 text-center text-xl font-black uppercase tracking-[0.4em] mb-10 relative z-10">Current Champions</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
              {currentWinners.map((winner, idx) => (
                <div key={idx} className="text-center p-6 bg-white/5 rounded-[40px] border border-white/10 relative">
                  {/* 선정 횟수 표시 */}
                  <div className="absolute -top-3 -right-3 bg-yellow-400 text-black text-xs px-3 py-1 rounded-full font-black shadow-lg">
                    {winner.totalCount}회 선정
                  </div>
                  <div className="w-16 h-16 bg-yellow-400 rounded-full flex items-center justify-center text-black mx-auto mb-4">
                    <Crown size={32} fill="currentColor" />
                  </div>
                  <p className="text-yellow-500 text-sm font-black uppercase mb-1">{winner.award_name}</p>
                  <h3 className="text-2xl font-black">{winner.student_name}</h3>
                </div>
              ))}
            </div>
            
            <div className="absolute top-0 left-1/2 -translate-x-1/2 opacity-5 pointer-events-none">
              <Trophy size={400} color="#EAB308" />
            </div>
          </div>
        )}

        {/* 타이틀 섹션 */}
        <div className="text-center mb-16">
          <h2 className="text-3xl font-black tracking-tighter uppercase mb-2">우리 반의 활동 순위</h2>
          <p className="text-gray-500 font-bold text-base uppercase tracking-widest">우리 반 전체 순위 및 활동 이력</p>
        </div>

        {/* 랭킹 리스트 (개인별 과거 상 이름 포함) */}
        <div className="space-y-4 font-sans">
          {students.map((student, index) => (
            <div 
              key={student.id} 
              className={`p-8 rounded-[40px] flex flex-col gap-4 transition-all ${
                index === 0 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600 text-black scale-105 shadow-2xl' : 'bg-[#111] border border-[#222] text-white'
              }`}
            >
              <div className="flex justify-between items-center text-black">
                <div className="flex items-center gap-8 text-black">
                  <span className={`text-3xl font-black italic ${index === 0 ? 'text-black' : 'text-[#333]'}`}>
                    {index + 1 < 10 ? `0${index + 1}` : index + 1}
                  </span>
                  <div>
                    <h4 className={`text-2xl font-black tracking-tight ${index === 0 ? 'text-black' : 'text-white'}`}>{student.name}</h4>
                    <p className={`text-sm font-black uppercase tracking-widest ${index === 0 ? 'text-black/60' : 'text-gray-500'}`}>
                      {index === 0 ? 'Top Explorer' : 'Explorer'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-black">
                  <span className={`text-3xl font-black ${index === 0 ? 'text-black' : 'text-white'}`}>{student.badgeCount}</span>
                  <Medal size={28} className={index === 0 ? 'text-black' : 'text-yellow-500'} />
                </div>
              </div>

              {/* 개별 수상 이력 표시 (작은 글씨로 나열) */}
              {student.history.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                  {student.history.map((award: string, i: number) => (
                    <span key={i} className={`text-[10px] px-3 py-1 rounded-full font-black border tracking-tight ${
                      index === 0 ? 'bg-black/10 border-black/20 text-black/80' : 'bg-white/5 border-white/10 text-gray-400'
                    }`}>
                      #{award}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}