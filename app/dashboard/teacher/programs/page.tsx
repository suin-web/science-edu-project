'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Header from '@/components/Header';
import { RotateCcw, Search, Check, Users, BookOpen } from 'lucide-react';
import { getPrograms, getUnitHierarchy } from '@/lib/api'; 
import { Database } from '@/types/database.types';

type Program = Database['public']['Tables']['programs']['Row'];
type Unit = Database['public']['Tables']['units']['Row'];

export default function TeacherProgramSearchPage() {
  const [allPrograms, setAllPrograms] = useState<Program[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);

  // 필터 상태 관리
  const [searchKeyword, setSearchKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [selectedSchool, setSelectedSchool] = useState('전체');
  const [selectedSubject, setSelectedSubject] = useState('전체');
  const [selectedMainUnit, setSelectedMainUnit] = useState('전체');
  const [selectedSubUnit, setSelectedSubUnit] = useState('전체');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const [progData, unitData] = await Promise.all([
          getPrograms(),
          getUnitHierarchy('통합과학1')
        ]);
        setAllPrograms(progData);
        setUnits(unitData);
      } catch (error) {
        console.error('데이터 로딩 실패:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  // 학교급/교과 옵션 계산
  const schoolOptions = useMemo(() => ['전체', ...Array.from(new Set(allPrograms.map(p => p.school_level).filter(Boolean)))], [allPrograms]);
  const subjectOptions = useMemo(() => {
    if (selectedSchool === '전체') return ['전체'];
    return ['전체', ...Array.from(new Set(allPrograms.filter(p => p.school_level === selectedSchool).map(p => p.subject).filter(Boolean)))];
  }, [allPrograms, selectedSchool]);

  // 교과 선택 후 대단원 활성화
  const mainUnitOptions = useMemo(() => {
    if (selectedSubject === '전체') return ['전체'];
    return ['전체', ...units.filter(u => u.subject === selectedSubject && !u.parent_id).map(u => u.title)];
  }, [units, selectedSubject]);

  // 대단원 선택 후 중단원 활성화
  const subUnitOptions = useMemo(() => {
    if (selectedMainUnit === '전체') return ['전체'];
    const mainUnitObj = units.find(u => u.title === selectedMainUnit);
    return ['전체', ...units.filter(u => u.parent_id === mainUnitObj?.id).map(u => u.title)];
  }, [units, selectedMainUnit]);

  // 통합 필터링 로직
  const filteredPrograms = useMemo(() => {
    return allPrograms.filter(p => {
      const matchSchool = selectedSchool === '전체' || p.school_level === selectedSchool;
      const matchSubject = selectedSubject === '전체' || p.subject === selectedSubject;
      const matchKeyword = p.title.toLowerCase().includes(appliedKeyword.toLowerCase()) || (p.description?.toLowerCase().includes(appliedKeyword.toLowerCase()) ?? false);
      const matchCategory = selectedCategories.length === 0 || (p.category && selectedCategories.includes(p.category));
      const matchType = selectedTypes.length === 0 || (p.type && selectedTypes.includes(p.type));
      
      const matchUnit = selectedSubUnit !== '전체' ? p.unit_id === units.find(u => u.title === selectedSubUnit)?.id 
                        : selectedMainUnit !== '전체' ? p.unit_id === units.find(u => u.title === selectedMainUnit)?.id || units.filter(u => u.parent_id === units.find(mu => mu.title === selectedMainUnit)?.id).some(su => su.id === p.unit_id)
                        : true;

      return matchSchool && matchSubject && matchKeyword && matchCategory && matchType && matchUnit;
    });
  }, [allPrograms, selectedSchool, selectedSubject, appliedKeyword, selectedCategories, selectedTypes, selectedMainUnit, selectedSubUnit, units]);

  const handleCheckboxChange = (value: string, state: string[], setState: React.Dispatch<React.SetStateAction<string[]>>) => {
    setState(state.includes(value) ? state.filter(item => item !== value) : [...state, value]);
  };

  const categories = ['물리', '화학', '생물', '지구과학', '기타'];
  const types = ['시뮬레이션', '가상 실험', '학습용 게임'];

  return (
    <div className="min-h-screen bg-white font-sans">
      <Header />
      
      <section style={{ backgroundColor: '#111827' }} className="pt-32 pb-16 px-6 flex justify-center w-full">
        <div className="max-w-6xl w-full">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">학습 프로그램 관리</h1>
              <p className="text-gray-400 text-sm">수업에 활용할 프로그램을 검색하고 학급에 배정할 수 있습니다.</p>
            </div>
            <button onClick={() => window.location.reload()} className="flex items-center gap-2 text-gray-400 hover:text-white transition-all text-sm group">
              <RotateCcw size={14} className="group-hover:rotate-[-45deg] transition-transform" />
              필터 초기화
            </button>
          </div>
          
          <div className="bg-white/5 backdrop-blur-xl rounded-[40px] p-10 border border-white/10 shadow-2xl">
            <div className="flex gap-4 mb-10">
              <div className="relative flex-1">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={22} />
                <input 
                  type="text" value={searchKeyword} 
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && setAppliedKeyword(searchKeyword)}
                  placeholder="프로그램명 또는 키워드 검색" 
                  className="w-full pl-14 pr-6 py-5 rounded-2xl bg-white/5 border border-white/10 text-white text-lg focus:outline-none focus:border-sci-blue transition-all"
                />
              </div>
              <button onClick={() => setAppliedKeyword(searchKeyword)} className="bg-sci-blue hover:bg-[#7AB0D4] text-white px-10 rounded-2xl font-bold text-lg transition-all shadow-lg shadow-sci-blue/20">검색</button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: '학교급', val: selectedSchool, set: (v:any)=>{setSelectedSchool(v); setSelectedSubject('전체'); setSelectedMainUnit('전체'); setSelectedSubUnit('전체');}, opt: schoolOptions },
                    { label: '교과', val: selectedSubject, set: (v:any)=>{setSelectedSubject(v); setSelectedMainUnit('전체'); setSelectedSubUnit('전체');}, opt: subjectOptions, dis: selectedSchool === '전체' },
                    { label: '대단원', val: selectedMainUnit, set: (v:any)=>{setSelectedMainUnit(v); setSelectedSubUnit('전체');}, opt: mainUnitOptions, dis: selectedSubject === '전체' },
                    { label: '중단원', val: selectedSubUnit, set: setSelectedSubUnit, opt: subUnitOptions, dis: selectedMainUnit === '전체' }
                  ].map((f) => (
                    <div key={f.label} className="flex flex-col gap-2">
                      <label className="text-gray-400 text-[10px] font-bold ml-1 uppercase">{f.label}</label>
                      <select 
                        value={f.val} onChange={(e) => f.set(e.target.value)} disabled={f.dis}
                        className={`p-4 rounded-xl bg-[#1a1f2e] border border-white/10 text-white appearance-none text-sm ${f.dis ? 'opacity-30' : 'cursor-pointer'}`}
                      >
                        {f.opt.map(o => <option key={o} value={o || ""} className="bg-[#111827]">{o}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-10 border-l border-white/10 pl-0 lg:pl-10">
                <div className="flex-1">
                  <label className="text-gray-400 text-[10px] font-bold mb-4 block uppercase tracking-widest">분류</label>
                  <div className="grid grid-cols-2 gap-3">
                    {categories.map((cat) => (
                      <label key={cat} className="flex items-center gap-3 cursor-pointer group">
                        <div className="relative flex items-center">
                          <input type="checkbox" checked={selectedCategories.includes(cat)} onChange={() => handleCheckboxChange(cat, selectedCategories, setSelectedCategories)} className="peer appearance-none w-5 h-5 border border-white/20 rounded-md checked:bg-sci-blue transition-all" />
                          <Check className="absolute text-white opacity-0 peer-checked:opacity-100 transition-opacity left-0.5" size={16} />
                        </div>
                        <span className="text-gray-300 group-hover:text-white transition-colors text-sm">{cat}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="flex-1">
                  <label className="text-gray-400 text-[10px] font-bold mb-4 block uppercase tracking-widest">유형</label>
                  <div className="flex flex-col gap-3">
                    {types.map((type) => (
                      <label key={type} className="flex items-center gap-3 cursor-pointer group">
                        <div className="relative flex items-center">
                          <input type="checkbox" checked={selectedTypes.includes(type)} onChange={() => handleCheckboxChange(type, selectedTypes, setSelectedTypes)} className="peer appearance-none w-5 h-5 border border-white/20 rounded-md checked:bg-sci-blue transition-all" />
                          <Check className="absolute text-white opacity-0 peer-checked:opacity-100 transition-opacity left-0.5" size={16} />
                        </div>
                        <span className="text-gray-300 group-hover:text-white transition-colors text-sm">{type}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto py-16 px-6">
        <h2 className="text-2xl font-bold mb-10 border-b pb-4">총 <span className="text-sci-blue">{loading ? '...' : filteredPrograms.length}</span>개의 프로그램</h2>
        <div className="grid grid-cols-1 gap-10">
          {filteredPrograms.map((item) => {
            // 프로그램의 현재 단원 정보 찾기
            const currentUnit = units.find(u => u.id === item.unit_id);
            // 부모(대단원) 정보 찾기
            const parentUnit = currentUnit?.parent_id ? units.find(u => u.id === currentUnit.parent_id) : null;
            
            // 계층 텍스트 구성
            const unitPathText = parentUnit 
              ? `${parentUnit.title} > ${currentUnit?.title}` 
              : currentUnit?.title || '미지정 단원';

            return (
              <div key={item.id} className="flex flex-col md:flex-row bg-white border border-gray-100 rounded-[40px] overflow-hidden shadow-sm hover:shadow-xl transition-all group cursor-pointer items-stretch min-h-[260px]">
                <div className="w-full md:w-[320px] bg-[#F3F4F6] relative overflow-hidden shrink-0">
                  {item.thumbnail_url ? (
                    <img src={item.thumbnail_url} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full" /> 
                  )}
                  <div className="absolute top-5 left-5 bg-black/40 backdrop-blur-md text-white text-[10px] px-3 py-1.5 rounded-full font-bold uppercase">{item.type}</div>
                </div>
                
                <div className="p-10 flex flex-col justify-center flex-1">
                  <div className="mb-4">
                    {/* 대단원 > 중단원 계층 텍스트 표시 */}
                    <span className="text-sci-blue/70 font-semibold text-sm">{item.subject} | {unitPathText}</span>
                    <h3 className="text-[28px] font-bold mt-1 text-[#4B5563] group-hover:text-sci-blue transition-colors leading-tight tracking-tight">{item.title}</h3>
                  </div>
                  <p className="text-[#6B7280] text-base leading-relaxed line-clamp-2 mb-8">
                    {item.description}
                  </p>

                  <div className="flex gap-4">
                    <button className="flex items-center gap-2 bg-[#111827] hover:bg-black text-white px-6 py-3 rounded-2xl font-bold text-sm transition-all shadow-lg">
                      <Users size={16} />
                      우리 반에 배정하기
                    </button>
                    <button className="flex items-center gap-2 border border-gray-200 text-gray-600 px-6 py-3 rounded-2xl font-bold text-sm hover:bg-gray-50 transition-all">
                      <BookOpen size={16} />
                      수업 가이드 보기
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}