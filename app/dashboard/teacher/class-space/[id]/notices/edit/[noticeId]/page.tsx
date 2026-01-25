'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Send, ChevronDown } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { getMyClassrooms } from '@/lib/api'; // 학급 목록을 가져오기 위한 API 추가

interface NoticeFormData {
  classroom_id: string; // 학급 ID 추가
  title: string;
  content: string;
  is_important: boolean;
}

export default function TeacherNoticeEdit() {
  const { id, noticeId } = useParams(); 
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [myClasses, setMyClasses] = useState<any[]>([]); // 선생님의 학급 목록 상태
  
  const [formData, setFormData] = useState<NoticeFormData>({ 
    classroom_id: '',
    title: '', 
    content: '',
    is_important: false 
  });

  // 1. 초기 데이터 로드 (학급 목록 + 기존 공지 내용)
  useEffect(() => {
    const initEditPage = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // 선생님이 담당하는 학급 목록 가져오기
      const classes = await getMyClassrooms(session.user.id, 'teacher');
      setMyClasses(classes || []);

      // 기존 공지 데이터 불러오기
      const { data: noticeData } = await supabase
        .from('class_notices')
        .select('*')
        .eq('id', noticeId)
        .maybeSingle();

      if (noticeData) {
        setFormData({
          classroom_id: noticeData.classroom_id,
          title: noticeData.title,
          content: noticeData.content,
          is_important: noticeData.category === 'important'
        });
      }
      setLoading(false);
    };
    initEditPage();
  }, [noticeId]);

  // 2. 수정된 내용 저장하기 (학급 이동 포함)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);

    try {
      const { error } = await supabase
        .from('class_notices')
        .update({
          classroom_id: formData.classroom_id, // 변경된 학급 ID 반영
          title: formData.title,
          content: formData.content,
          category: formData.is_important ? 'important' : 'general'
        } as any)
        .eq('id', noticeId);

      if (error) throw error;

      alert('공지가 수정되었습니다.');
      router.push(`/notices/${noticeId}`); 
    } catch (error: any) {
      alert(`수정 실패: ${error.message}`);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="pt-32 text-center font-black">데이터 로딩 중...</div>;

  return (
    <div className="min-h-screen bg-white pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-2xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-10 transition-all text-sm">
          <ArrowLeft size={16} /> 취소하고 돌아가기
        </button>

        <div className="bg-gray-50 p-12 rounded-[45px] border border-gray-100 shadow-sm">
          <h2 className="text-3xl font-black mb-10 uppercase tracking-tighter flex items-center gap-3 text-black">
            <Send size={28} className="text-sci-blue" /> 공지사항 수정
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* 학급 선택 드롭다운 추가 */}
            <div className="space-y-2">
              <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">대상 학급 변경</label>
              <div className="relative">
                <select 
                  value={formData.classroom_id}
                  onChange={e => setFormData({...formData, classroom_id: e.target.value})}
                  className="w-full p-5 bg-white rounded-[25px] font-black text-sm outline-none appearance-none border border-gray-100 focus:ring-4 focus:ring-black/5 transition-all cursor-pointer text-black"
                >
                  {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
              </div>
            </div>

            <div className="flex items-center gap-3 px-2">
              <input 
                type="checkbox" 
                id="is_important"
                checked={formData.is_important}
                onChange={e => setFormData({...formData, is_important: e.target.checked})}
                className="w-5 h-5 accent-sci-blue cursor-pointer"
              />
              <label htmlFor="is_important" className="text-sm font-black text-gray-600 cursor-pointer">
                필독 공지로 설정합니다.
              </label>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">제목</label>
              <input 
                type="text" required
                value={formData.title}
                className="w-full bg-transparent border-b-2 border-gray-200 p-2 outline-none font-black text-2xl focus:border-black transition-all text-black"
                onChange={e => setFormData({...formData, title: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">내용</label>
              <textarea 
                rows={8} required
                value={formData.content}
                className="w-full p-8 bg-white rounded-[35px] border-none outline-none font-bold text-base focus:ring-4 focus:ring-black/5 shadow-inner leading-relaxed text-black"
                onChange={e => setFormData({...formData, content: e.target.value})}
              />
            </div>

            <button 
              type="submit" 
              disabled={updating}
              className="w-full bg-black text-white py-6 rounded-[25px] font-black text-lg hover:bg-sci-blue transition-all disabled:bg-gray-200 shadow-xl"
            >
              {updating ? '수정 중...' : '수정 완료'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}