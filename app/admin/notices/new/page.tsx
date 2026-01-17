'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createNotice } from '@/lib/api';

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
      await createNotice(formData);
      alert('공지사항이 성공적으로 등록되었습니다!');
      router.push('/admin/dashboard'); // 대시보드로 복귀
    } catch (err) {
      alert('등록 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-10 bg-white shadow-2xl rounded-[40px] my-10 border border-gray-100">
      <div className="mb-10">
        <h1 className="text-3xl font-black italic tracking-tighter text-black uppercase">Create Notice</h1>
        <p className="text-gray-400 font-bold text-[10px] mt-2 uppercase tracking-widest text-black">General Announcement</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex items-center gap-3 p-4 bg-orange-50 rounded-2xl border-2 border-transparent hover:border-orange-200 transition-all cursor-pointer"
             onClick={() => setFormData({...formData, is_important: !formData.is_important})}>
          <input 
            type="checkbox" 
            checked={formData.is_important}
            onChange={() => {}} 
            className="w-5 h-5 accent-orange-500"
          />
          <span className="text-sm font-black text-orange-600 uppercase italic">Set as Important (필독 공지)</span>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Notice Title</label>
          <input 
            placeholder="공지사항 제목을 입력하세요"
            className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black text-black"
            onChange={e => setFormData({...formData, title: e.target.value})}
          />
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Content</label>
          <textarea 
            placeholder="공지 내용을 상세히 작성하세요."
            rows={10}
            className="w-full p-6 bg-gray-50 rounded-3xl font-bold text-sm outline-none focus:ring-2 focus:ring-black text-black"
            onChange={e => setFormData({...formData, content: e.target.value})}
          />
        </div>

        <button 
          disabled={loading}
          className="w-full bg-[#111827] text-white py-5 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl hover:bg-black active:scale-[0.98] transition-all disabled:opacity-50"
        >
          {loading ? 'Posting...' : 'Publish Notice'}
        </button>
      </form>
    </div>
  );
}