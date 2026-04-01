'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { createProgram, getUnitHierarchy, getPrograms } from '@/lib/api';
import { ArrowLeft, Check } from 'lucide-react';

export default function AdminProgramCreate() {
  const router = useRouter();
  const [units, setUnits] = useState<any[]>([]);
  const [allPrograms, setAllPrograms] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);

  // [수정 포인트 1] category와 type의 기본값을 빈 배열([])로 변경!
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    subject: '',         
    school_level: '' as any, 
    category: [] as string[], // 글자 하나가 아니라 배열로 저장
    type: [] as string[],     // 글자 하나가 아니라 배열로 저장
    unit_id: '',                
    thumbnail_url: '',          
    path_url: '',               
  });

  const [selectedMainUnit, setSelectedMainUnit] = useState('전체');

  const categories = ['물리', '화학', '생명과학', '지구과학', '기타'];
  const types = ['시뮬레이션', '가상 실험', '학습용 게임'];

  useEffect(() => {
    async function init() {
      try {
        const progData = await getPrograms();
        setAllPrograms(progData);
      } catch (error) {
        console.error(error);
      } finally {
        setFetchLoading(false);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (!formData.subject) {
      setUnits([]);
      return;
    }

    async function loadUnits() {
      const unitData: any[] = await getUnitHierarchy(formData.subject);
      setUnits(unitData || []);
      setSelectedMainUnit('전체');
      setFormData(prev => ({ ...prev, unit_id: '' }));
    }
    loadUnits();
  }, [formData.subject]);

  const schoolOptions = useMemo(() => ['전체', ...Array.from(new Set(allPrograms.map(p => p.school_level).filter(Boolean)))], [allPrograms]);
  
  const subjectOptions = useMemo(() => {
    const filtered = formData.school_level === '전체' || !formData.school_level
      ? allPrograms 
      : allPrograms.filter(p => p.school_level === formData.school_level);
    return ['전체', ...Array.from(new Set(filtered.map(p => p.subject).filter(Boolean)))];
  }, [allPrograms, formData.school_level]);

  const mainUnitOptions = useMemo(() => {
    if (!formData.subject || formData.subject === '전체') return ['전체'];
    return ['전체', ...units.filter(u => !u.parent_id).map(u => u.title)];
  }, [units, formData.subject]);

  const subUnitOptions = useMemo(() => {
    if (selectedMainUnit === '전체') return [];
    const mainUnitObj = units.find(u => u.title === selectedMainUnit);
    return units.filter(u => u.parent_id === mainUnitObj?.id);
  }, [units, selectedMainUnit]);

  // [수정 포인트 2] 체크박스 중복 선택/해제를 처리해주는 함수 추가!
  const handleCheckboxToggle = (field: 'category' | 'type', value: string) => {
    setFormData((prev) => {
      const currentArray = prev[field];
      if (currentArray.includes(value)) {
        // 이미 선택되어 있으면 배열에서 빼기 (선택 해제)
        return { ...prev, [field]: currentArray.filter((item) => item !== value) };
      } else {
        // 안 선택되어 있으면 배열에 넣기 (선택 추가)
        return { ...prev, [field]: [...currentArray, value] };
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.subject || formData.subject === '전체') return alert('과목을 선택해주세요.');
    if (!formData.school_level || formData.school_level === '전체') return alert('학교급을 선택해주세요.');
    // [수정 포인트 3] 배열이 비어있는지(.length === 0) 확인
    if (formData.category.length === 0) return alert('분류(카테고리)를 최소 1개 이상 선택해주세요.');
    if (formData.type.length === 0) return alert('유형(프로그램 타입)을 최소 1개 이상 선택해주세요.');
    if (!formData.unit_id) return alert('단원을 선택해주세요.');

    setLoading(true);
    try {
      await createProgram(formData);
      alert('성공적으로 등록되었습니다!');
      router.push('/admin/programs');
    } catch (err) {
      alert('등록 중 오류가 발생했습니다.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) return <div className="p-20 text-center font-black">데이터 로드 중...</div>;

  return (
    <div className="min-h-screen bg-[#F8F9FA] pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-end mb-12">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase mb-3">신규 프로그램 등록</h1>
            <p className="text-gray-600 font-bold text-lg">새로운 학습 콘텐츠를 시스템에 추가합니다.</p>
          </div>
          <button 
            onClick={() => router.push('/admin/programs')} 
            className="flex items-center gap-2 text-base font-black text-gray-400 hover:text-black transition-all pb-1"
          >
            <ArrowLeft size={18} /> 돌아가기
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* 계층형 필터 섹션 */}
        <div className="bg-gray-50 p-8 rounded-[35px] border border-gray-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-gray-400 text-sm font-black ml-1 uppercase">학교급</label>
            <select value={formData.school_level} onChange={e => setFormData({...formData, school_level: e.target.value})} className="p-4 rounded-xl border border-gray-200 font-black text-sm outline-none focus:border-black transition-all cursor-pointer">
              {schoolOptions.map(o => <option key={o} value={o}>{o === 'high' ? '고등학교' : o === 'middle' ? '중학교' : o}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-gray-400 text-sm font-black ml-1 uppercase">교과</label>
            <select value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value, unit_id: ''})} className="p-4 rounded-xl border border-gray-200 font-black text-sm outline-none focus:border-black transition-all cursor-pointer">
              {subjectOptions.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-gray-400 text-sm font-black ml-1 uppercase">대단원</label>
            <select value={selectedMainUnit} onChange={e => { setSelectedMainUnit(e.target.value); setFormData({...formData, unit_id: ''}); }} className="p-4 rounded-xl border border-gray-200 font-black text-sm outline-none focus:border-black transition-all cursor-pointer">
              {mainUnitOptions.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-gray-400 text-sm font-black ml-1 uppercase">중단원</label>
            <select value={formData.unit_id} onChange={e => setFormData({...formData, unit_id: e.target.value})} className="p-4 rounded-xl border border-gray-200 font-black text-sm outline-none focus:border-black transition-all cursor-pointer" disabled={selectedMainUnit === '전체'}>
              <option value="">중단원 선택</option>
              {subUnitOptions.map(u => <option key={u.id} value={u.id}>{u.title}</option>)}
            </select>
          </div>
        </div>

        {/* 분류 및 유형 선택 섹션 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-gray-50 p-8 rounded-[35px] border border-gray-100">
          <div>
            <label className="text-gray-400 text-sm font-black mb-6 block uppercase tracking-widest">분류 (카테고리)</label>
            <div className="grid grid-cols-2 gap-4">
              {categories.map((cat) => (
                <label key={cat} className="flex items-center gap-3 cursor-pointer group">
                  <div className="relative flex items-center">
                    {/* [수정 포인트 4] type을 checkbox로 변경, 배열 includes()로 체크 확인 */}
                    <input 
                      type="checkbox" 
                      checked={formData.category.includes(cat)} 
                      onChange={() => handleCheckboxToggle('category', cat)} 
                      className="peer appearance-none w-6 h-6 border-2 border-gray-300 rounded-md checked:bg-black checked:border-black transition-all" 
                    />
                    <Check className="absolute text-white opacity-0 peer-checked:opacity-100 left-1" size={18} />
                  </div>
                  <span className="text-black font-black text-sm">{cat}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="text-gray-400 text-sm font-black mb-6 block uppercase tracking-widest">유형 (프로그램 타입)</label>
            <div className="flex flex-col gap-4">
              {types.map((type) => (
                <label key={type} className="flex items-center gap-3 cursor-pointer group">
                  <div className="relative flex items-center">
                    {/* [수정 포인트 4] type을 checkbox로 변경, 배열 includes()로 체크 확인 */}
                    <input 
                      type="checkbox" 
                      checked={formData.type.includes(type)} 
                      onChange={() => handleCheckboxToggle('type', type)} 
                      className="peer appearance-none w-6 h-6 border-2 border-gray-300 rounded-md checked:bg-black checked:border-black transition-all" 
                    />
                    <Check className="absolute text-white opacity-0 peer-checked:opacity-100 left-1" size={18} />
                  </div>
                  <span className="text-black font-black text-sm">{type}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* 상세 정보 입력 섹션 */}
        <div className="space-y-6 pt-6 border-t border-gray-100">
          <div className="flex flex-col gap-2">
            <label className="text-gray-400 text-sm font-black ml-1 uppercase">프로그램 제목</label>
            <input value={formData.title} placeholder="제목을 입력하세요" required className="w-full p-5 bg-gray-50 rounded-[25px] font-black text-sm outline-none border-2 border-transparent focus:border-black transition-all" onChange={e => setFormData({...formData, title: e.target.value})} />
          </div>
          
          <div className="flex flex-col gap-2">
            <label className="text-gray-400 text-sm font-black ml-1 uppercase">상세 설명</label>
            <textarea value={formData.description} placeholder="설명을 입력하세요" rows={4} className="w-full p-5 bg-gray-50 rounded-[25px] font-bold text-sm outline-none border-2 border-transparent focus:border-black transition-all resize-none" onChange={e => setFormData({...formData, description: e.target.value})} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col gap-2">
              <label className="text-gray-400 text-sm font-black ml-1 uppercase">실행 경로 (URL)</label>
              <input value={formData.path_url || ''} placeholder="경로를 입력하세요" required className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none border-2 border-transparent focus:border-black transition-all" onChange={e => setFormData({...formData, path_url: e.target.value})} />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-gray-400 text-sm font-black ml-1 uppercase">썸네일 이미지 주소 (URL)</label>
              <div className="space-y-3">
                <input value={formData.thumbnail_url || ''} placeholder="이미지 주소를 입력하세요" className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-sm outline-none border-2 border-transparent focus:border-black transition-all" onChange={e => setFormData({...formData, thumbnail_url: e.target.value})} />
                {formData.thumbnail_url && (
                  <div className="w-full aspect-video rounded-3xl overflow-hidden border border-gray-100">
                    <img src={formData.thumbnail_url} alt="미리보기" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 하단 버튼 섹션 */}
        <div className="flex gap-4 mt-8">
          <button type="button" onClick={() => router.push('/admin/programs')} className="flex-1 bg-gray-100 text-gray-500 p-6 rounded-[30px] font-black text-lg transition-all hover:bg-gray-200">취소</button>
          <button type="submit" disabled={loading} className="flex-[2] bg-black text-white p-6 rounded-[30px] font-black text-lg tracking-widest shadow-xl hover:bg-gray-800 active:scale-[0.98] transition-all disabled:opacity-50">
            {loading ? '등록 중...' : '프로그램 등록 완료'}
          </button>
        </div>
      </form>
    </div>
  );
}