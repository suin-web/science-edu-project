'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Image as ImageIcon, Plus, Trash2, ArrowLeft, LayoutGrid } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function TeacherActivityManagement() {
  const { id } = useParams();
  const router = useRouter();
  const [sections, setSections] = useState<any[]>([]);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSections();
  }, [id]);

  // 섹션 목록 가져오기
  const fetchSections = async () => {
    const { data } = await supabase
      .from('class_activity_sections')
      .select('*')
      .eq('classroom_id', id)
      .order('created_at', { ascending: false });
    if (data) setSections(data);
  };

  // 새로운 수업 섹션 생성
  const createSection = async () => {
    if (!newSectionTitle) return alert('수업 주제를 입력해주세요!');
    setLoading(true);
    const { error } = await supabase
      .from('class_activity_sections')
      .insert([{ classroom_id: id, title: newSectionTitle }]);

    if (!error) {
      setNewSectionTitle('');
      fetchSections();
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-5xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-8 transition-all">
          <ArrowLeft size={18} /> 이전으로
        </button>

        <div className="flex justify-between items-end mb-12">
          <div>
            <h1 className="text-3xl font-black tracking-tighter uppercase mb-2">활동 게시판 관리</h1>
            <p className="text-gray-500 font-bold">수업 섹션을 생성하여 학생들이 활동을 공유하게 하세요.</p>
          </div>
        </div>

        {/* 섹션 생성 폼 */}
        <div className="bg-white p-8 rounded-[40px] shadow-sm border border-gray-100 mb-10">
          <h3 className="text-lg font-black mb-4 flex items-center gap-2">
            <Plus size={20} className="text-sci-blue" /> 새로운 수업 섹션 만들기
          </h3>
          <div className="flex gap-4">
            <input 
              type="text" 
              value={newSectionTitle}
              onChange={(e) => setNewSectionTitle(e.target.value)}
              placeholder="예: 01. 현미경을 이용한 세포 관찰 기록"
              className="flex-1 p-5 bg-gray-50 rounded-[25px] border-none focus:ring-2 focus:ring-black font-bold text-sm"
            />
            <button 
              onClick={createSection}
              disabled={loading}
              className="px-8 bg-black text-white rounded-[25px] font-black hover:bg-sci-blue transition-all disabled:bg-gray-200"
            >
              생성
            </button>
          </div>
        </div>

        {/* 생성된 섹션 목록 */}
        <div className="space-y-4">
          <h3 className="text-lg font-black ml-2 mb-6 flex items-center gap-2">
            <LayoutGrid size={20} /> 생성된 수업 목록 ({sections.length})
          </h3>
          {sections.length > 0 ? sections.map((section) => (
            <div key={section.id} className="bg-white p-8 rounded-[40px] shadow-sm border border-gray-100 flex justify-between items-center group hover:border-black transition-all">
              <div className="flex items-center gap-6">
                <div className="p-4 bg-gray-50 rounded-2xl group-hover:bg-black group-hover:text-white transition-all">
                  <ImageIcon size={24} />
                </div>
                <div>
                  <h4 className="text-xl font-black">{section.title}</h4>
                  <p className="text-xs text-gray-400 font-bold uppercase mt-1">Created at {new Date(section.created_at).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => router.push(`/dashboard/teacher/class-space/${id}/activities/${section.id}`)}
                  className="px-6 py-3 bg-gray-50 rounded-2xl font-black text-xs hover:bg-black hover:text-white transition-all"
                >
                  게시물 보기
                </button>
                <button className="p-3 text-gray-300 hover:text-red-500 transition-colors">
                  <Trash2 size={20} />
                </button>
              </div>
            </div>
          )) : (
            <div className="py-20 text-center bg-white rounded-[40px] border-2 border-dashed border-gray-100 text-gray-400 font-bold">
              아직 생성된 수업 섹션이 없습니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}