'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, ChevronDown, Send, User } from 'lucide-react'; // User 아이콘 추가
import { getMyClassrooms } from '@/lib/api';
import { supabase } from '@/lib/supabaseClient';

// 1. formData의 타입을 정확하게 정의해서 TypeScript 에러 해결
interface NoticeFormData {
  classroom_id: string;
  title: string;
  content: string;
  is_important: boolean; // 이 속성이 누락되어 image_e88eed.png 에러가 났던 거야!
}

export default function TeacherNoticeWrite() {
  const { id } = useParams();
  const router = useRouter();

  // 2. 초기 상태에 정의한 인터페이스 적용
  const [formData, setFormData] = useState<NoticeFormData>({ 
    classroom_id: id as string, 
    title: '', 
    content: '',
    is_important: false // 기본값 추가
  });
  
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
    setLoading(true);

    try {
      // 현재 로그인한 사용자 정보 가져오기
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('로그인 정보가 없습니다.');

      // 3. insert 시 'as any'를 사용하여 DB 스키마와의 유연성 확보
      const { error } = await supabase
        .from('class_notices') 
        .insert([{
          classroom_id: formData.classroom_id,
          title: formData.title,
          content: formData.content,
          // category 필드 결정 로직
          category: formData.is_important ? 'important' : 'general', 
          teacher_id: user.id
        } as any]); 

      if (error) throw error; 

      alert('공지가 등록되었습니다.');
      // 4. 아까 맞춘 쿼리 스트링 경로(?id=...&tab=class)로 정확히 이동
      router.push(`/notices?id=${formData.classroom_id}&tab=class`); 
    } catch (error: any) {
      console.error('공지 등록 에러:', error);
      // 빈 괄호 {} 대신 구체적인 메시지 출력
      alert(`등록 실패: ${error.message || '권한이 없습니다.'}`); 
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-2xl mx-auto">
        <button 
          onClick={() => router.back()} 
          className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-5 transition-all uppercase text-sm tracking-widest"
        >
          <ArrowLeft size={16} /> 돌아가기
        </button>

        <div className="bg-gray-50 p-12 rounded-[45px] border border-gray-100 shadow-sm">
          <h2 className="text-3xl font-black mb-10 uppercase tracking-tighter flex items-center gap-3">
            <Send size={28} className="text-sci-blue" /> 공지사항 등록
          </h2>
          
          <form onSubmit={handleSubmit} className="flex flex-col gap-8">
            <div className="flex flex-col">
              <label className="text-sm font-black ml-1 uppercase text-gray-400 tracking-widest mb-3">학급 선택</label>
              <div className="relative">
                <select 
                  value={formData.classroom_id}
                  onChange={e => setFormData({...formData, classroom_id: e.target.value})}
                  className="w-full p-5 bg-white rounded-[15px] font-black text-sm outline-none appearance-none border border-gray-100 focus:ring-2 focus:ring-black/5 transition-all cursor-pointer text-black"
                >
                  {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
              </div>
            </div>

            {/* [추가] 중요 공지 여부 체크박스 */}
            <div className="flex items-center gap-3 px-2">
              <input 
                type="checkbox" 
                id="is_important"
                checked={formData.is_important}
                onChange={e => setFormData({...formData, is_important: e.target.checked})}
                className="w-5 h-5 accent-sci-blue cursor-pointer"
              />
              <label htmlFor="is_important" className="text-sm font-black text-gray-600 cursor-pointer">
                이 공지를 필독으로 설정합니다.
              </label>
            </div>

            <div className="flex flex-col">
              <label className="text-sm font-black ml-1 uppercase text-gray-400 tracking-widest mb-2">공지 제목</label>
              <input 
                type="text" placeholder="제목을 입력하세요" required
                value={formData.title}
                className="w-full bg-transparent border-b-2 border-gray-200 p-2 outline-none font-black text-2xl focus:border-black transition-all placeholder:text-gray-300 text-black"
                onChange={e => setFormData({...formData, title: e.target.value})}
              />
            </div>
            
            <div className="flex flex-col">
              <label className="text-sm font-black ml-1 uppercase text-gray-400 tracking-widest mb-3">공지 내용</label>
              <textarea 
                placeholder="공지 내용을 작성하세요." rows={8} required
                value={formData.content}
                className="w-full p-5 bg-white rounded-[15px] border-none outline-none font-bold text-base focus:ring-2 focus:ring-black/5 placeholder:text-gray-300 shadow-inner leading-relaxed text-black"
                onChange={e => setFormData({...formData, content: e.target.value})}
              />
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-black text-white py-6 rounded-[25px] font-black text-lg hover:bg-sci-blue transition-all active:scale-[0.98] disabled:bg-gray-200 uppercase tracking-tighter flex items-center justify-center gap-2 shadow-xl"
            >
              {loading ? '게시중...' : '공지사항 등록하기'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}