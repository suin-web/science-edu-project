'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createNotice } from '@/lib/api';
import { ArrowLeft, Check } from 'lucide-react';

export default function AdminNoticeCreate() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    is_important: false
  });

const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.content) return alert('제목과 내용을 모두 입력해주세요.');

    setLoading(true);
    try {
      // TypeScript 오류(ts2353) 해결을 위해 'as any'를 사용하여 
      // DB 스키마에 정의된 category 컬럼에 데이터를 강제로 매칭해
      await createNotice({
        title: formData.title,
        content: formData.content,
        is_important: formData.is_important,
        category: formData.is_important ? 'important' : 'general'
      } as any); 

      alert('공지사항이 성공적으로 등록되었습니다!');
      router.push('/admin/notices');
    } catch (err) {
      alert('등록 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-4xl mx-auto p-12 bg-white shadow-2xl rounded-[45px] border border-gray-100">
        
        {/* 헤더 영역 */}
        <div className="flex justify-between items-end mb-12">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase mb-2">새 공지사항 작성</h1>
            <p className="text-gray-500 font-bold text-lg">전체 사용자에게 알릴 내용을 작성합니다.</p>
          </div>
          <button 
            onClick={() => router.push('/admin/notices')} 
            className="flex items-center gap-2 text-base font-black text-gray-400 hover:text-black transition-all pb-1"
          >
            <ArrowLeft size={18} /> 돌아가기
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-7">
          {/* 필독 공지 설정 박스 */}
          <div 
            className={`flex items-center gap-4 p-6 rounded-[30px] border-2 transition-all cursor-pointer mb-2 ${
              formData.is_important ? 'bg-blue-50 border-sci-blue' : 'bg-gray-50 border-transparent'
            }`}
            onClick={() => setFormData({...formData, is_important: !formData.is_important})}
          >
            <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
              formData.is_important ? 'bg-sci-blue text-white' : 'bg-white text-gray-200 border border-gray-200'
            }`}>
              <Check size={18} strokeWidth={4} />
            </div>
            <span className={`text-lg font-black ${formData.is_important ? 'text-sci-blue' : 'text-gray-400'}`}>
              필독 공지로 설정합니다.
            </span>
          </div>

          {/* 제목 입력: mb-3를 추가해서 입력창과 간격을 벌렸어 */}
          <div className="flex flex-col">
            <label className="text-sm font-black text-gray-400 uppercase ml-1 tracking-widest mb-3">공지 제목</label>
            <input 
              placeholder="공지사항 제목을 입력하세요"
              value={formData.title}
              className="w-full p-5 bg-gray-50 rounded-[22px] font-black text-xl outline-none border-2 border-transparent focus:border-black transition-all"
              onChange={e => setFormData({...formData, title: e.target.value})}
            />
          </div>

          {/* 내용 입력: mb-3를 추가해서 입력창과 간격을 벌렸어 */}
          <div className="flex flex-col">
            <label className="text-sm font-black text-gray-400 uppercase ml-1 tracking-widest mb-3">공지 내용</label>
            <textarea 
              placeholder="사용자들에게 전달할 내용을 상세히 작성하세요."
              value={formData.content}
              rows={10}
              className="w-full p-6 bg-gray-50 rounded-[35px] font-bold text-lg outline-none border-2 border-transparent focus:border-black transition-all resize-none"
              onChange={e => setFormData({...formData, content: e.target.value})}
            />
          </div>

          {/* 버튼 영역 */}
          <div className="flex gap-4 pt-6">
            <button 
              type="button" 
              onClick={() => router.push('/admin/notices')}
              className="flex-1 bg-gray-100 text-gray-500 p-5 rounded-[25px] font-black text-lg transition-all hover:bg-gray-200"
            >
              취소
            </button>
            <button 
              disabled={loading}
              className="flex-[2] bg-black text-white p-5 rounded-[25px] font-black text-lg tracking-widest shadow-xl hover:bg-gray-800 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {loading ? '처리 중...' : '게시하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}