'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Trophy, ArrowLeft, Star, CheckCircle2, Award } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function TeacherHallOfFameManagement() {
  const { id } = useParams();
  const router = useRouter();
  const [students, setStudents] = useState<any[]>([]);
  const [topStudentId, setTopStudentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchClassData();
  }, [id]);

  const fetchClassData = async () => {
    // 1. 현재 학급의 탐구왕(top_student_id) 정보 가져오기
    const { data: classData } = await supabase.from('classrooms').select('top_student_id').eq('id', id).single();
    if (classData) setTopStudentId(classData.top_student_id);

    // 2. 학생 목록 및 각 학생의 뱃지 획득 수 가져오기
    const { data: memberData } = await supabase
      .from('classroom_members')
      .select(`
        student_id,
        profiles:student_id (full_name),
        student_badges:student_id (count)
      `)
      .eq('classroom_id', id);

    if (memberData) {
      // 뱃지 수 기준으로 정렬
      const sorted = memberData.map((m: any) => ({
        id: m.student_id,
        name: m.profiles.full_name,
        badgeCount: m.student_badges?.[0]?.count || 0
      })).sort((a, b) => b.badgeCount - a.badgeCount);
      
      setStudents(sorted);
    }
  };

  // 탐구왕(상단 고정) 설정 로직
  const setHallOfFame = async (studentId: string) => {
    setLoading(true);
    const { error } = await supabase
      .from('classrooms')
      .update({ top_student_id: studentId })
      .eq('id', id);

    if (!error) {
      setTopStudentId(studentId);
      alert('이달의 탐구왕이 선정되었습니다!');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-5xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-8 transition-all">
          <ArrowLeft size={18} /> 관리 허브로
        </button>

        <div className="mb-12">
          <h1 className="text-3xl font-black tracking-tighter uppercase mb-2">명예의 전당 관리</h1>
          <p className="text-gray-500 font-bold text-lg">우리 반 최고의 탐구자를 선정해 상단에 노출하세요.</p>
        </div>

        {/* 학생 랭킹 리스트 */}
        <div className="bg-white rounded-[45px] shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-100 font-sans">
              <tr>
                <th className="p-8 text-xs font-black text-gray-400 uppercase tracking-widest">Rank</th>
                <th className="p-8 text-xs font-black text-gray-400 uppercase tracking-widest">Name</th>
                <th className="p-8 text-xs font-black text-gray-400 uppercase tracking-widest text-center">Badges</th>
                <th className="p-8 text-xs font-black text-gray-400 uppercase tracking-widest text-right">Action</th>
              </tr>
            </thead>
            <tbody className="font-sans">
              {students.map((student, index) => (
                <tr key={student.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="p-8">
                    <span className="text-2xl font-black italic text-gray-200">#{index + 1}</span>
                  </td>
                  <td className="p-8">
                    <div className="flex items-center gap-3">
                      <span className="font-black text-lg">{student.name}</span>
                      {topStudentId === student.id && <CheckCircle2 size={16} className="text-yellow-500" />}
                    </div>
                  </td>
                  <td className="p-8 text-center font-black text-xl">{student.badgeCount}개</td>
                  <td className="p-8 text-right">
                    <button 
                      onClick={() => setHallOfFame(student.id)}
                      disabled={loading || topStudentId === student.id}
                      className={`px-6 py-3 rounded-2xl font-black text-xs uppercase transition-all ${
                        topStudentId === student.id 
                        ? 'bg-yellow-400 text-black cursor-default' 
                        : 'bg-black text-white hover:bg-sci-blue active:scale-95'
                      }`}
                    >
                      {topStudentId === student.id ? '선정 완료' : '탐구왕 선정'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}