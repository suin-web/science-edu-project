'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Trash2, Megaphone } from 'lucide-react';

export default function AdminNoticeList() {
  const [notices, setNotices] = useState<any[]>([]);

  useEffect(() => { fetchNotices(); }, []);

  const fetchNotices = async () => {
    const { data } = await supabase.from('notices').select('*').order('created_at', { ascending: false });
    if (data) setNotices(data);
  };

  const handleDelete = async (id: string) => {
    if (confirm('이 공지사항을 삭제하시겠습니까?')) {
      await supabase.from('notices').delete().eq('id', id);
      fetchNotices();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-black italic tracking-tighter text-black uppercase mb-8">Notice Board Management</h1>
        
        <div className="space-y-4">
          {notices.map((notice) => (
            <div key={notice.id} className="bg-white p-6 rounded-[30px] shadow-sm border border-gray-100 flex items-center justify-between group text-black">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-2xl ${notice.is_important ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-400'}`}>
                  <Megaphone size={20} />
                </div>
                <div>
                  <h4 className="font-black text-sm">{notice.is_important && <span className="text-orange-600">[필독] </span>}{notice.title}</h4>
                  <p className="text-[10px] font-bold text-gray-400 uppercase mt-1">{new Date(notice.created_at).toLocaleDateString()}</p>
                </div>
              </div>
              <button onClick={() => handleDelete(notice.id)} className="p-3 text-gray-300 hover:text-red-500 transition-colors">
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}