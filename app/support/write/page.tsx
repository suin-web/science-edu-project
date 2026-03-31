'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { createInquiry } from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function SupportWritePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [formData, setFormData] = useState({ title: '', content: '', is_private: false, password: '' });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user || null));
  }, []);

  const createMaskedId = (email?: string) => {
    if (!email) return '비회원';
    const [id, domain] = email.split('@');
    return id.slice(0, 3) + '***@' + domain;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.is_private && !user && !formData.password) return alert('비밀번호를 입력해주세요.');
    
    try {
      await createInquiry({
        user_id: user ? user.id : null, 
        author_masked_id: createMaskedId(user?.email),
        ...formData
      });
      alert('문의가 성공적으로 등록되었습니다.');
      router.push('/support');
    } catch (err) {
      alert('등록 중 오류가 발생했습니다.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-6 flex justify-center">
      <div className="max-w-2xl w-full bg-white p-10 rounded-[40px] shadow-xl border border-gray-100">
        <h2 className="text-2xl font-black mb-10 text-center tracking-tight">1:1 문의 작성</h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-400 ml-1 uppercase">Title</label>
            <input 
              type="text" placeholder="문의 제목을 입력하세요" required
              className="w-full p-4 bg-gray-50 rounded-2xl outline-none font-bold text-sm focus:ring-2 focus:ring-sci-blue transition-all"
              onChange={e => setFormData({...formData, title: e.target.value})}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-400 ml-1 uppercase">Message</label>
            <textarea 
              placeholder="상세한 문의 내용을 입력하세요" rows={8} required
              className="w-full p-4 bg-gray-50 rounded-2xl outline-none font-medium text-sm focus:ring-2 focus:ring-sci-blue transition-all"
              onChange={e => setFormData({...formData, content: e.target.value})}
            />
          </div>
          
          <div className="bg-gray-50 p-6 rounded-3xl flex flex-col gap-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                className="w-5 h-5 accent-[#111827] rounded-lg"
                checked={formData.is_private}
                onChange={e => setFormData({...formData, is_private: e.target.checked})}
              />
              <span className="text-sm font-bold text-gray-700 uppercase tracking-tight">비밀글로 설정하기 (Private)</span>
            </label>

            {/* 비로그인 유저가 비밀글 체크 시 비밀번호 입력창 등장 */}
            {formData.is_private && !user && (
              <div className="flex flex-col gap-2 mt-2 pt-4 border-t border-gray-200">
                <span className="text-[10px] font-bold text-red-400 uppercase">* 비회원 비밀번호를 설정해주세요 (4자리)</span>
                <input 
                  type="password" placeholder="PASSWORD" maxLength={4} required
                  className="w-full p-3 bg-white border border-gray-200 rounded-xl outline-none font-black text-center tracking-widest focus:border-sci-blue"
                  onChange={e => setFormData({...formData, password: e.target.value})}
                />
              </div>
            )}
          </div>

          <button type="submit" className="w-full bg-[#111827] text-white py-5 rounded-2xl font-black shadow-lg hover:bg-black active:scale-95 transition-all uppercase tracking-widest">
            문의 등록하기
          </button>
        </form>
      </div>
    </div>
  );
}