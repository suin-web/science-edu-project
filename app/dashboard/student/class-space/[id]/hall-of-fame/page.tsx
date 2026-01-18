'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Trophy, ArrowLeft, Star, Medal } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function StudentHallOfFame() {
  const { id } = useParams();
  const router = useRouter();
  const [students, setStudents] = useState<any[]>([]);

  useEffect(() => {
    fetchRanking();
  }, [id]);

  const fetchRanking = async () => {
    const { data } = await supabase
      .from('classroom_members')
      .select(`
        student_id,
        profiles:student_id (full_name),
        student_badges:student_id (count)
      `)
      .eq('classroom_id', id);

    if (data) {
      const sorted = data.map((m: any) => ({
        id: m.student_id,
        name: m.profiles.full_name,
        badgeCount: m.student_badges?.[0]?.count || 0
      })).sort((a, b) => b.badgeCount - a.badgeCount);
      
      setStudents(sorted);
    }
  };

  return (
    <div className="min-h-screen bg-[#000] pt-28 pb-12 px-6 text-white font-sans">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-500 font-black hover:text-white mb-12 transition-all">
          <ArrowLeft size={18} /> 이전으로
        </button>

        <div className="text-center mb-16">
          <div className="w-20 h-20 bg-yellow-400 rounded-full flex items-center justify-center text-black mx-auto mb-6 shadow-[0_0_50px_rgba(250,204,21,0.3)]">
            <Trophy size={40} />
          </div>
          <h1 className="text-5xl font-black tracking-tighter uppercase mb-3">Hall of Fame</h1>
          <p className="text-gray-400 font-bold text-lg uppercase tracking-widest">우리 반 명예의 전당</p>
        </div>

        {/* 랭킹 리스트 (다크 모드 스타일로 임팩트 강조) */}
        <div className="space-y-4 font-sans">
          {students.map((student, index) => (
            <div 
              key={student.id} 
              className={`p-8 rounded-[40px] flex justify-between items-center transition-all ${
                index === 0 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600 text-black scale-105 shadow-2xl' : 'bg-[#111] border border-[#222] text-white'
              }`}
            >
              <div className="flex items-center gap-8">
                <span className={`text-3xl font-black italic ${index === 0 ? 'text-black' : 'text-[#333]'}`}>
                  {index + 1 < 10 ? `0${index + 1}` : index + 1}
                </span>
                <div>
                  <h4 className="text-2xl font-black tracking-tight">{student.name}</h4>
                  <p className={`text-xs font-black uppercase tracking-widest ${index === 0 ? 'text-black/60' : 'text-gray-500'}`}>
                    {index === 0 ? 'Top Explorer' : 'Explorer'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-3xl font-black">{student.badgeCount}</span>
                <Medal size={24} className={index === 0 ? 'text-black' : 'text-yellow-500'} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}