'use client';

import React, { useEffect, useState } from 'react';
import { getInquiries } from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function AdminSupportList() {
  const [inquiries, setInquiries] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    // 답변 대기 중인 글을 우선적으로 가져옴
    getInquiries().then(data => {
      const sorted = data.sort((a: any, b: any) => (a.status === 'pending' ? -1 : 1));
      setInquiries(sorted);
    });
  }, []);

  return (
    <div className="min-h-screen bg-white pt-24 pb-12 px-6">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-2xl font-black mb-8">문의 답변 관리</h2>
        <div className="space-y-4">
          {inquiries.map(item => (
            <div 
              key={item.id} 
              onClick={() => router.push(`/support/${item.id}`)} // 상세페이지 공유 사용
              className="p-6 border rounded-3xl flex justify-between items-center hover:bg-gray-50 cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <span className={`px-3 py-1 rounded-md text-[10px] font-black uppercase ${item.status === 'pending' ? 'bg-red-50 text-red-400' : 'bg-gray-100 text-gray-400'}`}>
                  {item.status === 'pending' ? '대기' : '완료'}
                </span>
                <span className="font-bold">{item.title}</span>
              </div>
              <button className="text-xs font-bold text-sci-blue hover:underline">상세보기 & 답변하기</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}