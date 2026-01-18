'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, ChevronDown, Send } from 'lucide-react';
import { createClassNotice, getMyClassrooms } from '@/lib/api';
import { supabase } from '@/lib/supabaseClient';

export default function TeacherNoticeWrite() {
  const { id } = useParams();
  const router = useRouter();
  const [formData, setFormData] = useState({ classroom_id: id as string, title: '', content: '' });
  const [myClasses, setMyClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchClasses = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        // 선생님이 담당하는 모든 반 목록 불러오기
        const classes = await getMyClassrooms(session.user.id, 'teacher');
        setMyClasses(classes || []);
      }
    };
    fetchClasses();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.content) return alert('모든 필드를 입력해주세요.');

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // 공지 생성 API 호출
      await createClassNotice({
        classroom_id: formData.classroom_id,
        title: formData.title,
        content: formData.content,
        author_id: session.user.id
      });
      
      alert('학급 공지가 성공적으로 등록되었습니다.');
      // 등록한 학급의 공지 목록 탭으로 이동
      router.push(`/notices?type=class&classId=${formData.classroom_id}`);
    } catch (error) {
      console.error('공지 등록 에러:', error);
      alert('등록 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-2xl mx-auto">
        {/* 네비게이션 */}
        <button 
          onClick={() => router.back()} 
          className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-10 transition-all uppercase text-[10px] tracking-widest"
        >
          <ArrowLeft size={16} /> Back to Dashboard
        </button>

        <div className="bg-gray-50 p-12 rounded-[45px] border border-gray-100 shadow-sm">
          <h2 className="text-3xl font-black mb-10 italic uppercase tracking-tighter flex items-center gap-3">
            <Send size={28} className="text-sci-blue" /> Publish Notice
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* [추가] 학급 선택 드롭다운 */}
            <div className="space-y-2">
              <label className="text-[10px] font-black ml-1 uppercase text-gray-400 tracking-widest">Target Classroom</label>
              <div className="relative">
                <select 
                  value={formData.classroom_id}
                  onChange={e => setFormData({...formData, classroom_id: e.target.value})}
                  className="w-full p-5 bg-white rounded-[25px] font-black text-sm outline-none appearance-none border border-gray-100 focus:ring-4 focus:ring-black/5 transition-all cursor-pointer"
                >
                  {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
              </div>
            </div>

            {/* 제목 입력 */}
            <div className="space-y-2">
              <label className="text-[10px] font-black ml-1 uppercase text-gray-400 tracking-widest">Notice Title</label>
              <input 
                type="text" placeholder="제목을 입력하세요" required
                className="w-full bg-transparent border-b-2 border-gray-200 p-2 outline-none font-black text-2xl focus:border-black transition-all placeholder:text-gray-200"
                onChange={e => setFormData({...formData, title: e.target.value})}
              />
            </div>
            
            {/* 내용 입력 */}
            <div className="space-y-2">
              <label className="text-[10px] font-black ml-1 uppercase text-gray-400 tracking-widest">Content</label>
              <textarea 
                placeholder="공지 내용을 상세히 작성하세요." rows={8} required
                className="w-full p-8 bg-white rounded-[35px] border-none outline-none font-bold text-base focus:ring-4 focus:ring-black/5 shadow-inner leading-relaxed"
                onChange={e => setFormData({...formData, content: e.target.value})}
              />
            </div>

            {/* 제출 버튼 */}
            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-black text-white py-6 rounded-[25px] font-black text-lg hover:bg-sci-blue transition-all active:scale-[0.98] disabled:bg-gray-200 uppercase tracking-tighter flex items-center justify-center gap-2"
            >
              {loading ? 'Publishing...' : 'Confirm & Post Notice'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}