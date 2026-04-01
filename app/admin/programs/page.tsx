'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { getPrograms, getUnitHierarchy } from '@/lib/api';
import { Edit, Trash2, Plus, Search, ArrowLeft, RotateCcw, Check } from 'lucide-react';
import { Database } from '@/types/database.types';

type Program = Database['public']['Tables']['programs']['Row'];
type Unit = Database['public']['Tables']['units']['Row'];

export default function AdminProgramListPage() {
  const router = useRouter();
  const [allPrograms, setAllPrograms] = useState<Program[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);

  // 검색 및 필터 상태 관리
  const [searchKeyword, setSearchKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [selectedSchool, setSelectedSchool] = useState('전체');
  const [selectedSubject, setSelectedSubject] = useState('전체');
  const [selectedMainUnit, setSelectedMainUnit] = useState('전체');
  const [selectedSubUnit, setSelectedSubUnit] = useState('전체');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [progData, unitData] = await Promise.all([
        getPrograms(),
        getUnitHierarchy('통합과학1') // 기본 기준 단원 로드
      ]);
      setAllPrograms(progData);
      setUnits(unitData);
    } catch (error) {
      console.error('데이터 로딩 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (confirm(`'${title}' 프로그램을 정말 삭제하시겠습니까?`)) {
      const { error } = await supabase.from('programs').delete().eq('id', id);
      if (!error) {
        alert('삭제되었습니다.');
        fetchInitialData();
      }
    }
  };

  // 필터 옵션 계산 로직 (학생용 페이지와 동일)
  const schoolOptions = useMemo(() => ['전체', ...Array.from(new Set(allPrograms.map(p => p.school_level).filter(Boolean)))], [allPrograms]);
  const subjectOptions = useMemo(() => {
    if (selectedSchool === '전체') return ['전체'];
    return ['전체', ...Array.from(new Set(allPrograms.filter(p => p.school_level === selectedSchool).map(p => p.subject).filter(Boolean)))];
  }, [allPrograms, selectedSchool]);

  const mainUnitOptions = useMemo(() => {
    if (selectedSubject === '전체') return ['전체'];
    return ['전체', ...units.filter(u => u.subject === selectedSubject && !u.parent_id).map(u => u.title)];
  }, [units, selectedSubject]);

  const subUnitOptions = useMemo(() => {
    if (selectedMainUnit === '전체') return ['전체'];
    const mainUnitObj = units.find(u => u.title === selectedMainUnit);
    return ['전체', ...units.filter(u => u.parent_id === mainUnitObj?.id).map(u => u.title)];
  }, [units, selectedMainUnit]);

  // 필터링된 결과 계산
  const filteredPrograms = useMemo(() => {
    // 1. 기존 조건에 맞게 먼저 필터링
    const filtered = allPrograms.filter(p => {
      const matchSchool = selectedSchool === '전체' || p.school_level === selectedSchool;
      const matchSubject = selectedSubject === '전체' || p.subject === selectedSubject;
      const matchKeyword = p.title.toLowerCase().includes(appliedKeyword.toLowerCase());
      
      const matchCategory = selectedCategories.length === 0 || 
        (p.category && Array.isArray(p.category) && p.category.some(c => selectedCategories.includes(c)));

      const matchType = selectedTypes.length === 0 || 
        (p.type && Array.isArray(p.type) && p.type.some(t => selectedTypes.includes(t)));

      const matchUnit = selectedSubUnit !== '전체' ? p.unit_id === units.find(u => u.title === selectedSubUnit)?.id 
                        : selectedMainUnit !== '전체' ? p.unit_id === units.find(u => u.title === selectedMainUnit)?.id || units.filter(u => u.parent_id === units.find(mu => mu.title === selectedMainUnit)?.id).some(su => su.id === p.unit_id)
                        : true;
      return matchSchool && matchSubject && matchKeyword && matchCategory && matchType && matchUnit;
    });

    // 💡 2. 교과서 목차 순서대로 단원 ID 줄 세우기 (대단원 -> 중단원)
    const orderedUnitIds: string[] = [];
    const mainUnits = units.filter(u => !u.parent_id); 
    
    mainUnits.forEach(main => {
      orderedUnitIds.push(main.id);
      const subUnits = units.filter(u => u.parent_id === main.id);
      subUnits.forEach(sub => orderedUnitIds.push(sub.id));
    });

    // 💡 3. 완성된 목차 순서를 보고 프로그램 정렬하기
    return [...filtered].sort((a, b) => {
      // 빈 문자열('') 대체 처리로 TypeScript 에러(ts2345) 방지
      const indexA = orderedUnitIds.indexOf(a.unit_id || '');
      const indexB = orderedUnitIds.indexOf(b.unit_id || '');
      
      // 단원 정보가 매칭되지 않는 프로그램은 맨 뒤로 배치
      const orderA = indexA !== -1 ? indexA : 99999;
      const orderB = indexB !== -1 ? indexB : 99999;
      
      // 1순위: 단원 순서대로 정렬
      if (orderA !== orderB) {
        return orderA - orderB;
      }
      // 2순위: 같은 단원 내에서는 프로그램 제목 가나다순 정렬
      return a.title.localeCompare(b.title);
    });
  }, [allPrograms, selectedSchool, selectedSubject, appliedKeyword, selectedCategories, selectedTypes, selectedMainUnit, selectedSubUnit, units]);

  const handleCheckboxChange = (value: string, state: string[], setState: React.Dispatch<React.SetStateAction<string[]>>) => {
    setState(state.includes(value) ? state.filter(item => item !== value) : [...state, value]);
  };

  const categories = ['물리', '화학', '생명과학', '지구과학', '기타'];
  const types = ['시뮬레이션', '가상 실험', '학습용 게임'];

  return (
    <div className="min-h-screen bg-white font-sans text-black">
      {/* 상단 헤더 & 필터 섹션 */}
      <section className="pt-28 pb-12 px-6 border-b border-gray-100">
        <div className="max-w-6xl mx-auto">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h1 className="text-4xl font-black tracking-tighter uppercase mb-2">프로그램 인벤토리</h1>
              <p className="text-gray-500 font-bold text-lg">등록된 프로그램을 관리하고 검색할 수 있습니다.</p>
            </div>
            <div className="flex gap-4">
              <button onClick={() => router.push('/admin/dashboard')} className="flex items-center gap-2 text-base font-black text-gray-400 hover:text-black transition-all pb-1">
                <ArrowLeft size={18} /> 돌아가기
              </button>
              <button onClick={() => router.push('/admin/programs/new')} className="bg-black text-white px-8 py-4 rounded-2xl font-black text-base flex items-center gap-2 shadow-xl hover:bg-gray-800 transition-all">
                <Plus size={20} /> 신규 등록
              </button>
            </div>
          </div>

          {/* 검색 바 */}
          <div className="bg-gray-50 rounded-[40px] p-10 border border-gray-100 shadow-sm mb-10">
            <div className="flex gap-4 mb-10">
              <div className="relative flex-1">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={22} />
                <input 
                  type="text" value={searchKeyword} 
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && setAppliedKeyword(searchKeyword)}
                  placeholder="관리할 실험 명칭을 검색하세요" 
                  className="w-full pl-14 pr-6 py-5 rounded-2xl bg-white border border-gray-200 text-black text-lg focus:outline-none focus:border-black transition-all"
                />
              </div>
              <button onClick={() => setAppliedKeyword(searchKeyword)} className="bg-black text-white px-10 rounded-2xl font-bold text-lg transition-all shadow-lg">검색</button>
              <button onClick={() => window.location.reload()} className="p-5 bg-white border border-gray-200 rounded-2xl text-gray-400 hover:text-black transition-all">
                <RotateCcw size={22} />
              </button>
            </div>

            {/* 필터 그룹 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: '학교급', val: selectedSchool, set: (v:any)=>{setSelectedSchool(v); setSelectedSubject('전체');}, opt: schoolOptions },
                  { label: '교과', val: selectedSubject, set: (v:any)=>{setSelectedSubject(v); setSelectedMainUnit('전체');}, opt: subjectOptions, dis: selectedSchool === '전체' },
                  { label: '대단원', val: selectedMainUnit, set: (v:any)=>{setSelectedMainUnit(v); setSelectedSubUnit('전체');}, opt: mainUnitOptions, dis: selectedSubject === '전체' },
                  { label: '중단원', val: selectedSubUnit, set: setSelectedSubUnit, opt: subUnitOptions, dis: selectedMainUnit === '전체' }
                ].map((f) => (
                  <div key={f.label} className="flex flex-col gap-2">
                    <label className="text-gray-400 text-sm font-black uppercase ml-1">{f.label}</label>
                    <select 
                      value={f.val} onChange={(e) => f.set(e.target.value)} disabled={f.dis}
                      className="p-4 rounded-xl bg-white border border-gray-200 text-black font-bold text-sm outline-none focus:border-black transition-all"
                    >
                      {f.opt.map(o => <option key={o} value={o || ""}>{o === 'high' ? '고등학교' : o === 'middle' ? '중학교' : o}</option>)}
                    </select>
                  </div>
                ))}
              </div>

              <div className="flex flex-col md:flex-row gap-10 border-l border-gray-100 pl-0 lg:pl-10">
                <div className="flex-1">
                  <label className="text-gray-400 text-sm font-black mb-4 block uppercase tracking-widest">분류</label>
                  <div className="grid grid-cols-3 gap-3">
                    {categories.map((cat) => (
                      <label key={cat} className="flex items-center gap-3 cursor-pointer group">
                        <div className="relative flex items-center">
                          <input type="checkbox" checked={selectedCategories.includes(cat)} onChange={() => handleCheckboxChange(cat, selectedCategories, setSelectedCategories)} className="peer appearance-none w-5 h-5 border border-gray-300 rounded-md checked:bg-black transition-all" />
                          <Check className="absolute text-white opacity-0 peer-checked:opacity-100 left-0.5" size={16} />
                        </div>
                        <span className="text-black font-bold text-sm">{cat}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="flex-1">
                  <label className="text-gray-400 text-sm font-black mb-4 block uppercase tracking-widest">유형</label>
                  <div className="flex flex-col gap-3">
                    {types.map((type) => (
                      <label key={type} className="flex items-center gap-3 cursor-pointer group">
                        <div className="relative flex items-center">
                          <input type="checkbox" checked={selectedTypes.includes(type)} onChange={() => handleCheckboxChange(type, selectedTypes, setSelectedTypes)} className="peer appearance-none w-5 h-5 border border-gray-300 rounded-md checked:bg-black transition-all" />
                          <Check className="absolute text-white opacity-0 peer-checked:opacity-100 left-0.5" size={16} />
                        </div>
                        <span className="text-black font-bold text-sm">{type}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 검색 결과 리스트 섹션 */}
      <main className="max-w-6xl mx-auto py-16 px-6">
        <h2 className="text-2xl font-black mb-10">총 <span className="text-sci-blue">{loading ? '...' : filteredPrograms.length}</span>개의 프로그램 관리</h2>
        <div className="grid grid-cols-1 gap-8">
          {filteredPrograms.map((item) => {
            const currentUnit = units.find(u => u.id === item.unit_id);
            const parentUnit = currentUnit?.parent_id ? units.find(u => u.id === currentUnit.parent_id) : null;
            const unitPathText = parentUnit ? `${parentUnit.title} > ${currentUnit?.title}` : currentUnit?.title || '미지정 단원';

            return (
              <div key={item.id} className="flex flex-col md:flex-row bg-white border border-gray-100 rounded-[40px] overflow-hidden shadow-sm hover:shadow-xl transition-all items-stretch group">
                {/* 썸네일 영역 */}
                <div className="w-full md:w-[280px] bg-gray-50 relative shrink-0">
                  {item.thumbnail_url && <img src={item.thumbnail_url} alt="" className="w-full h-full object-cover" />}
                  <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md text-white text-[10px] px-3 py-1.5 rounded-full font-bold uppercase">
                  {Array.isArray(item.type) ? item.type.join(', ') : item.type}
                </div>
              </div>
                
                {/* 정보 영역 */}
                <div className="p-10 flex flex-col justify-center flex-1">
                  <span className="text-sci-blue/70 font-bold text-sm mb-2 uppercase tracking-wide">
                    {item.subject} | {unitPathText}
                  </span>
                  <h3 className="text-2xl font-black mb-3 text-black">{item.title}</h3>
                  <p className="text-gray-400 text-base font-bold line-clamp-2 max-w-2xl">{item.description}</p>
                </div>

                {/* 관리 액션 영역 */}
                <div className="px-10 py-6 md:py-0 border-l border-gray-50 flex md:flex-col justify-center gap-3 bg-gray-50/30">
                  <button 
                    onClick={() => router.push(`/admin/programs/edit/${item.id}`)}
                    className="p-4 bg-white text-gray-400 rounded-2xl hover:bg-black hover:text-white transition-all shadow-sm border border-gray-100"
                    title="수정"
                  >
                    <Edit size={22} />
                  </button>
                  <button 
                    onClick={() => handleDelete(item.id, item.title)}
                    className="p-4 bg-white text-gray-400 rounded-2xl hover:bg-red-500 hover:text-white transition-all shadow-sm border border-gray-100"
                    title="삭제"
                  >
                    <Trash2 size={22} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}