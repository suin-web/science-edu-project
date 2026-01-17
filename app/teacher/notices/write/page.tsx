'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { getMyClassrooms, createClassNotice } from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function TeacherNoticeWrite() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [myClasses, setMyClasses] = useState<any[]>([]);
  const [formData, setFormData] = useState({ classroom_id: '', title: '', content: '' });

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setUser(session.user);
        // 담당 반 목록 가져오기
        const classes = await getMyClassrooms(session.user.id, 'teacher');
        setMyClasses(classes);
        if (classes.length > 0) setFormData(prev => ({ ...prev, classroom_id: classes[0].id }));
      }
    };
    init();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createClassNotice({
        ...formData,
        author_id: user.id
      });
      alert('학급 공지가 등록되었습니다.');
      router.push('/notices?type=class');
    } catch (err) {
      alert('등록 실패!');
    }
  };

  return (
    <div className="min-h-screen bg-white pt-24 pb-12 px-6">
      <div className="max-w-2xl mx-auto border-2 border-black p-10 rounded-[40px]">
        <h2 className="text-xl font-black mb-8 italic uppercase tracking-tighter">Class Notice Write</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="text-[10px] font-black ml-1 uppercase text-gray-400">Target Class</label>
            <select 
              className="w-full p-4 bg-gray-50 rounded-2xl font-bold mt-1 outline-none focus:ring-2 focus:ring-black"
              value={formData.classroom_id}
              onChange={e => setFormData({...formData, classroom_id: e.target.value})}
            >
              {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <input 
            type="text" placeholder="제목을 입력하세요" required
            className="w-full p-4 border-b-2 border-gray-100 outline-none font-bold text-lg focus:border-black transition-all"
            onChange={e => setFormData({...formData, title: e.target.value})}
          />
          <textarea 
            placeholder="우리 반 학생들에게 전할 내용을 적어주세요." rows={10} required
            className="w-full p-4 bg-gray-50 rounded-3xl outline-none font-medium text-sm focus:ring-2 focus:ring-black"
            onChange={e => setFormData({...formData, content: e.target.value})}
          />

          <button type="submit" className="w-full bg-black text-white py-5 rounded-2xl font-black hover:scale-[0.98] transition-all">
            공지 등록하기
          </button>
        </form>
      </div>
    </div>
  );
}