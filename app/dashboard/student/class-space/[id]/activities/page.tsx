'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ImageIcon, ArrowLeft, ArrowRight, Camera } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function StudentActivityLobby() {
  const { id } = useParams();
  const router = useRouter();
  const [sections, setSections] = useState<any[]>([]);

  useEffect(() => {
    const fetchSections = async () => {
      const { data } = await supabase
        .from('class_activity_sections')
        .select('*')
        .eq('classroom_id', id)
        .order('created_at', { ascending: false });
      if (data) setSections(data);
    };
    fetchSections();
  }, [id]);

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-5xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-8 transition-all">
          <ArrowLeft size={18} /> 돌아가기
        </button>

        <div className="mb-12">
          <h1 className="text-3xl font-black tracking-tighter uppercase mb-2 italic">우리 반 활동 게시판</h1>
          <p className="text-gray-500 font-bold">참여하고 싶은 수업 주제를 선택해 사진을 공유해 보세요!</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {sections.length > 0 ? sections.map((section) => (
            <div 
              key={section.id} 
              onClick={() => router.push(`/dashboard/student/class-space/${id}/activities/${section.id}`)}
              className="bg-white p-10 rounded-[45px] shadow-sm border border-gray-100 cursor-pointer hover:shadow-xl hover:border-black transition-all group"
            >
              <div className="flex justify-between items-center mb-8">
                <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-[20px] flex items-center justify-center group-hover:bg-black group-hover:text-white transition-all">
                  <Camera size={30} />
                </div>
                <ArrowRight className="text-gray-200 group-hover:text-black transition-colors" />
              </div>
              <h4 className="text-2xl font-black mb-2 tracking-tight">{section.title}</h4>
              <p className="text-sm text-gray-400 font-bold uppercase tracking-widest">Share your results +</p>
            </div>
          )) : (
            <div className="col-span-2 py-24 bg-white rounded-[45px] text-center border-2 border-dashed border-gray-100 text-gray-400 font-bold">
              아직 진행 중인 수업 활동이 없습니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}