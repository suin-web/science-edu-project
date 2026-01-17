'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { getUnitsBySubject } from '@/lib/api';

type ProgramLevel = 'middle' | 'high';

export default function AdminProgramEdit() {
  const router = useRouter();
  const { id } = useParams(); // URL에서 프로그램 ID 추출
  const [units, setUnits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    subject: '',         
    school_level: '' as any, 
    category: '',        // 물리, 화학, 생명과학, 지구과학, 기타
    type: '',            // 시뮬레이션, 가상 실험, 학습용 게임
    unit_id: '',                
    thumbnail_url: '',          
    path_url: '',               
  });

  // 1. 기존 프로그램 데이터 불러오기
  useEffect(() => {
    async function fetchProgramData() {
      const { data, error } = await supabase
        .from('programs')
        .select('*')
        .eq('id', id)
        .single();

      if (!error && data) {
        setFormData(data);
      } else {
        alert('데이터를 불러오지 못했습니다.');
        router.push('/admin/programs');
      }
    }
    fetchProgramData();
  }, [id, router]);

  // 2. 과목에 따른 단원 리스트 불러오기 (과목 변경 시에도 연동)
  useEffect(() => {
    if (!formData.subject) return;

    async function loadUnits() {
      const unitData = await getUnitsBySubject(formData.subject);
      setUnits(unitData || []);
      setLoading(false);
    }
    loadUnits();
  }, [formData.subject]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 필수 항목 검증
    if (!formData.subject) return alert('과목을 선택해주세요.');
    if (!formData.school_level) return alert('학교급을 선택해주세요.');
    if (!formData.category) return alert('카테고리를 선택해주세요.');
    if (!formData.type) return alert('프로그램 타입을 선택해주세요.');
    if (!formData.unit_id) return alert('단원을 선택해주세요.');

    setUpdating(true);
    try {
      const { error } = await supabase
        .from('programs')
        .update(formData)
        .eq('id', id);

      if (error) throw error;
      alert('성공적으로 수정되었습니다!');
      router.push('/admin/programs');
    } catch (err) {
      alert('수정 중 오류가 발생했습니다.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="p-20 text-center font-black">LOADING DATA...</div>;

  return (
    <div className="max-w-3xl mx-auto p-10 bg-white shadow-2xl rounded-[40px] my-10 border border-gray-100">
      <div className="mb-10 text-black">
        <h1 className="text-3xl font-black italic tracking-tighter uppercase leading-tight">Edit<br/>Program</h1>
        <p className="text-gray-400 font-bold text-[10px] mt-2 uppercase tracking-[0.2em]">Editing ID: {id}</p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 분류 섹션 */}
        <div className="grid grid-cols-2 gap-4">
          {/* 과목 선택 */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Subject</label>
            <select 
              value={formData.subject}
              onChange={(e) => setFormData({...formData, subject: e.target.value, unit_id: ''})}
              className="p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all text-black"
            >
              <option value="physics">물리</option>
              <option value="chemistry">화학</option>
              <option value="biology">생명과학</option>
              <option value="earth">지구과학</option>
            </select>
          </div>

          {/* 학교급 선택 */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black text-gray-400 uppercase ml-1">School Level</label>
            <select 
              value={formData.school_level}
              onChange={(e) => setFormData({...formData, school_level: e.target.value as ProgramLevel})}
              className="p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all text-black"
            >
              <option value="high">고등학교</option>
              <option value="middle">중학교</option>
            </select>
          </div>

          {/* 카테고리 선택 */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Category</label>
            <select 
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value})}
              className="p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all text-black"
            >
              <option value="">-- 카테고리 선택 --</option>
              <option value="물리">물리</option>
              <option value="화학">화학</option>
              <option value="생명과학">생명과학</option>
              <option value="지구과학">지구과학</option>
              <option value="기타">기타</option>
            </select>
          </div>

          {/* 타입 선택 */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Type</label>
            <select 
              value={formData.type}
              onChange={(e) => setFormData({...formData, type: e.target.value})}
              className="p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all text-black"
            >
              <option value="">-- 타입 선택 --</option>
              <option value="시뮬레이션">시뮬레이션</option>
              <option value="가상 실험">가상 실험</option>
              <option value="학습용 게임">학습용 게임</option>
            </select>
          </div>
        </div>

        {/* 단원 선택 */}
        <div className="flex flex-col gap-2">
          <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Unit Assignment</label>
          <select 
            value={formData.unit_id}
            onChange={(e) => setFormData({...formData, unit_id: e.target.value})}
            className="p-4 bg-blue-50 text-sci-blue rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-sci-blue transition-all"
            required
          >
            <option value="">-- 단원을 선택하세요 --</option>
            {units.map(unit => (
              <option key={unit.id} value={unit.id}>
                [{unit.level === 1 ? '대단원' : '중단원'}] {unit.title}
              </option>
            ))}
          </select>
        </div>

        {/* 텍스트 정보 수정 */}
        <div className="space-y-4 pt-4 border-t border-gray-100">
          <input 
            value={formData.title}
            placeholder="Program Title" required 
            className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all text-black"
            onChange={e => setFormData({...formData, title: e.target.value})} 
          />
          <textarea 
            value={formData.description}
            placeholder="Description" rows={3}
            className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all text-black"
            onChange={e => setFormData({...formData, description: e.target.value})} 
          />
          <div className="grid grid-cols-2 gap-4">
            <input 
              value={formData.path_url}
              placeholder="Path URL" required
              className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all text-black"
              onChange={e => setFormData({...formData, path_url: e.target.value})} 
            />
            <input 
              value={formData.thumbnail_url}
              placeholder="Thumbnail URL (Optional)" 
              className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all text-black"
              onChange={e => setFormData({...formData, thumbnail_url: e.target.value})} 
            />
          </div>
        </div>

        <div className="flex gap-3 mt-4">
          <button 
            type="button" onClick={() => router.back()}
            className="flex-1 bg-gray-100 text-gray-500 p-5 rounded-[25px] font-black text-sm uppercase transition-all hover:bg-gray-200"
          >
            Cancel
          </button>
          <button 
            type="submit" disabled={updating}
            className="flex-[2] bg-black text-white p-5 rounded-[25px] font-black text-sm uppercase tracking-[0.2em] shadow-xl hover:bg-gray-800 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {updating ? 'Updating...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}