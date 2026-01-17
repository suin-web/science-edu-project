'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createProgram, getUnitsBySubject } from '@/lib/api';

type ProgramLevel = 'middle' | 'high';

export default function AdminProgramCreate() {
  const router = useRouter();
  const [units, setUnits] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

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

  // 과목 선택 시 해당 단원 리스트 불러오기
  useEffect(() => {
    if (!formData.subject) {
      setUnits([]);
      return;
    }

    async function loadUnits() {
      const unitData = await getUnitsBySubject(formData.subject);
      setUnits(unitData || []);
      setFormData(prev => ({ ...prev, unit_id: '' }));
    }
    loadUnits();
  }, [formData.subject]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 필수 항목 검증
    if (!formData.subject) return alert('과목을 선택해주세요.');
    if (!formData.school_level) return alert('학교급을 선택해주세요.');
    if (!formData.category) return alert('카테고리(과목 분류)를 선택해주세요.');
    if (!formData.type) return alert('프로그램 타입을 선택해주세요.');
    if (!formData.unit_id) return alert('연결할 단원을 선택해주세요.');
    if (!formData.path_url) return alert('실험 경로(URL)를 입력해주세요.');

    setLoading(true);
    try {
      await createProgram(formData);
      alert('성공적으로 등록되었습니다!');
      router.push('/admin/programs');
    } catch (err) {
      alert('등록 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-10 bg-white shadow-2xl rounded-[40px] my-10 border border-gray-100">
      <div className="mb-10">
        <h1 className="text-3xl font-black italic tracking-tighter text-black uppercase leading-tight">Add New<br/>Program</h1>
        <p className="text-gray-400 font-bold text-[10px] mt-2 uppercase tracking-[0.2em]">Inventory Management System</p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 드롭다운 분류 섹션 */}
        <div className="grid grid-cols-2 gap-4">
          {/* 1. 과목 (Subject) */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Subject</label>
            <select 
              value={formData.subject}
              onChange={(e) => setFormData({...formData, subject: e.target.value})}
              className="p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all"
            >
              <option value="">-- 과목 선택 --</option>
              <option value="physics">물리</option>
              <option value="chemistry">화학</option>
              <option value="biology">생명과학</option>
              <option value="earth">지구과학</option>
            </select>
          </div>

          {/* 2. 학교급 (Level) */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black text-gray-400 uppercase ml-1">School Level</label>
            <select 
              value={formData.school_level}
              onChange={(e) => setFormData({...formData, school_level: e.target.value as ProgramLevel})}
              className="p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all"
            >
              <option value="">-- 학교급 선택 --</option>
              <option value="high">고등학교</option>
              <option value="middle">중학교</option>
            </select>
          </div>

          {/* 3. 카테고리 */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Category</label>
            <select 
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value})}
              className="p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all"
            >
              <option value="">-- 카테고리 선택 --</option>
              <option value="물리">물리</option>
              <option value="화학">화학</option>
              <option value="생명과학">생명과학</option>
              <option value="지구과학">지구과학</option>
              <option value="기타">기타</option>
            </select>
          </div>

          {/* 4. 타입 */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Type</label>
            <select 
              value={formData.type}
              onChange={(e) => setFormData({...formData, type: e.target.value})}
              className="p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all"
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
            className={`p-4 rounded-2xl font-bold text-sm outline-none focus:ring-2 transition-all ${
              !formData.subject ? 'bg-gray-100 text-gray-300 cursor-not-allowed' : 'bg-blue-50 text-sci-blue focus:ring-sci-blue'
            }`}
            disabled={!formData.subject}
          >
            <option value="">-- 단원을 선택하세요 --</option>
            {units.map(unit => (
              <option key={unit.id} value={unit.id}>
                [{unit.level === 1 ? '대단원' : '중단원'}] {unit.title}
              </option>
            ))}
          </select>
        </div>

        {/* 텍스트 입력 섹션 */}
        <div className="space-y-4 pt-4 border-t border-gray-100">
          <input 
            placeholder="프로그램 제목 (Title)" required 
            className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all"
            onChange={e => setFormData({...formData, title: e.target.value})} 
          />
          <textarea 
            placeholder="상세 설명 (Description)" rows={3}
            className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all"
            onChange={e => setFormData({...formData, description: e.target.value})} 
          />
          <div className="grid grid-cols-2 gap-4">
            <input 
              placeholder="실험 경로 (e.g. /experiments/...)" required
              className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all"
              onChange={e => setFormData({...formData, path_url: e.target.value})} 
            />
            <input 
              placeholder="썸네일 이미지 경로" 
              className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-black transition-all"
              onChange={e => setFormData({...formData, thumbnail_url: e.target.value})} 
            />
          </div>
        </div>

        <button 
          type="submit" disabled={loading}
          className="w-full bg-[#111827] text-white p-5 rounded-[25px] font-black text-sm uppercase tracking-[0.2em] shadow-xl hover:bg-black active:scale-[0.98] transition-all disabled:opacity-50 mt-4"
        >
          {loading ? 'Processing...' : 'Register Program'}
        </button>
      </form>
    </div>
  );
}