'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Send } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function AdminNoticeEdit() {
  const { id } = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [formData, setFormData] = useState({ title: '', content: '', category: 'general' });

  useEffect(() => {
    const fetchNotice = async () => {
      const { data } = await supabase.from('class_notices').select('*').eq('id', id).maybeSingle();
      if (data) setFormData({ title: data.title, content: data.content, category: data.category });
      setLoading(false);
    };
    fetchNotice();
  }, [id]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    const { error } = await supabase
      .from('class_notices')
      .update({ title: formData.title, content: formData.content, category: formData.category } as any)
      .eq('id', id);

    if (!error) {
      alert('공지가 수정되었습니다.');
      router.push(`/notices/${id}`);
    }
    setUpdating(false);
  };

  if (loading) return <div className="pt-32 text-center font-black">로딩 중...</div>;

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-2xl mx-auto">
        <button onClick={() => router.back()} className="mb-8 text-gray-400 font-black hover:text-black flex items-center gap-2">
          <ArrowLeft size={16} /> 취소하고 돌아가기
        </button>
        <div className="bg-white p-12 rounded-[45px] border border-gray-100 shadow-sm">
          <h2 className="text-2xl font-black mb-10 uppercase text-sci-blue italic">Admin Notice Edit</h2>
          <form onSubmit={handleUpdate} className="space-y-6">
            <select 
              value={formData.category} 
              onChange={e => setFormData({...formData, category: e.target.value})}
              className="w-full p-4 bg-gray-50 rounded-2xl font-black outline-none"
            >
              <option value="general">일반 공지</option>
              <option value="important">필독 공지</option>
            </select>
            <input 
              type="text" value={formData.title} 
              onChange={e => setFormData({...formData, title: e.target.value})}
              className="w-full border-b-2 border-gray-100 p-2 font-black text-2xl outline-none"
            />
            <textarea 
              rows={10} value={formData.content} 
              onChange={e => setFormData({...formData, content: e.target.value})}
              className="w-full p-6 bg-gray-50 rounded-[30px] outline-none font-bold"
            />
            <button type="submit" disabled={updating} className="w-full bg-black text-white py-5 rounded-2xl font-black hover:bg-sci-blue transition-all">
              {updating ? '수정하는 중...' : '서비스 공지 수정 완료'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}