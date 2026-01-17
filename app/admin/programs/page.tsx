'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { Edit, Trash2, Plus, Search } from 'lucide-react';

export default function AdminProgramList() {
  const [programs, setPrograms] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchPrograms();
  }, []);

  const fetchPrograms = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('programs')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (!error && data) setPrograms(data);
    setLoading(false);
  };

  const handleDelete = async (id: string, title: string) => {
    if (confirm(`'${title}' 프로그램을 정말 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`)) {
      const { error } = await supabase.from('programs').delete().eq('id', id);
      if (error) {
        alert('삭제 중 오류가 발생했습니다.');
      } else {
        alert('삭제되었습니다.');
        fetchPrograms();
      }
    }
  };

  const filteredPrograms = programs.filter(p => 
    p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.category && p.category.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] pt-24 pb-12 px-6 text-black">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-black italic uppercase tracking-tighter">Program Inventory</h1>
            <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-1">Total {programs.length} Programs</p>
          </div>
          
          <div className="flex gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="검색 (제목, 과목, 분류)"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-2xl border-2 border-transparent bg-white focus:border-black outline-none font-bold text-sm transition-all shadow-sm"
              />
            </div>
            <button 
              onClick={() => router.push('/admin/programs/new')}
              className="bg-[#111827] text-white px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2 shadow-lg active:scale-95 transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> ADD NEW
            </button>
          </div>
        </div>

        <div className="bg-white rounded-[40px] shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="p-6 text-[10px] font-black uppercase text-gray-400 tracking-widest">Classification</th>
                <th className="p-6 text-[10px] font-black uppercase text-gray-400 tracking-widest">Program Details</th>
                <th className="p-6 text-[10px] font-black uppercase text-gray-400 tracking-widest text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={3} className="p-20 text-center font-bold text-gray-300">데이터를 불러오는 중입니다...</td></tr>
              ) : filteredPrograms.length > 0 ? (
                filteredPrograms.map((program) => (
                  <tr key={program.id} className="hover:bg-gray-50/80 transition-colors group">
                    <td className="p-6">
                      <div className="flex flex-col gap-1">
                        {/* 과목(Subject) 뱃지 */}
                        <span className="inline-block w-fit px-2 py-0.5 bg-black text-white text-[9px] font-black rounded uppercase">
                          {program.subject}
                        </span>
                        {/* 학교급, 카테고리, 타입 정보 통합 표시 */}
                        <span className="text-[10px] font-bold text-sci-blue uppercase">
                          {program.school_level === 'high' ? '고등' : '중등'} · {program.category || '미분류'} · {program.type}
                        </span>
                      </div>
                    </td>
                    <td className="p-6">
                      <h4 className="font-black text-black text-base mb-1">{program.title}</h4>
                      <p className="text-xs text-gray-400 font-medium line-clamp-1">{program.description}</p>
                    </td>
                    <td className="p-6">
                      <div className="flex justify-center gap-2">
                        <button 
                          onClick={() => router.push(`/admin/programs/edit/${program.id}`)}
                          className="p-3 bg-gray-100 text-gray-400 rounded-xl hover:bg-black hover:text-white transition-all shadow-sm"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDelete(program.id, program.title)}
                          className="p-3 bg-gray-100 text-gray-400 rounded-xl hover:bg-red-500 hover:text-white transition-all shadow-sm"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={3} className="p-20 text-center font-bold text-gray-300">검색 결과가 없습니다.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}