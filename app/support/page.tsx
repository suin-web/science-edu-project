'use client';

import React, { useEffect, useState } from 'react';
import { getInquiries } from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function SupportPage() {
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    getInquiries().then((data) => {
      setInquiries(data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-white pt-24 pb-12 px-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-end mb-10">
          <div>
            <h1 className="text-3xl font-black tracking-tighter text-sci-dark">고객 문의 게시판</h1>
            <p className="text-xs font-bold text-gray-400 mt-1 uppercase">1:1 Inquiry Board</p>
          </div>
          <button 
            onClick={() => router.push('/support/write')}
            className="bg-[#111827] text-white px-8 py-3 rounded-2xl font-bold text-sm shadow-lg active:scale-95 transition-all"
          >
            새 문의 작성하기
          </button>
        </div>

        <div className="border-t-2 border-black">
          {loading ? (
            <div className="p-20 text-center text-gray-300 font-bold animate-pulse">로딩 중...</div>
          ) : inquiries.length > 0 ? (
            inquiries.map((item) => (
              <div 
                key={item.id}
                onClick={() => router.push(`/support/${item.id}`)}
                className="group p-6 border-b border-gray-100 flex justify-between items-center cursor-pointer hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <span className={`text-[10px] font-black px-2 py-1 rounded-md uppercase ${item.status === 'pending' ? 'bg-gray-100 text-gray-400' : 'bg-sci-blue text-white'}`}>
                    {item.status === 'pending' ? 'Pending' : 'Answered'}
                  </span>
                  <span className="font-bold text-gray-800 group-hover:text-sci-blue transition-colors">
                    {item.is_private ? '🔒 비공개 문의입니다.' : item.title}
                  </span>
                </div>
                <span className="text-xs text-gray-300 font-bold">
                  {new Date(item.created_at).toLocaleDateString()}
                </span>
              </div>
            ))
          ) : (
            <div className="p-20 text-center text-gray-300 font-bold">등록된 문의가 없습니다.</div>
          )}
        </div>
      </div>
    </div>
  );
}