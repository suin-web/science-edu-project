'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import { RotateCcw, Search, Check, Users, BookOpen, X, QrCode, Download } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { getPrograms, getUnitHierarchy, getMyClassrooms } from '@/lib/api'; 
import { supabase } from '@/lib/supabaseClient';
import { Database } from '@/types/database.types';

type Program = Database['public']['Tables']['programs']['Row'];
type Unit = Database['public']['Tables']['units']['Row'];

export default function TeacherProgramSearchPage() {
  const router = useRouter();
  const [allPrograms, setAllPrograms] = useState<Program[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [myClasses, setMyClasses] = useState<any[]>([]); 
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState<Program | null>(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [qrProgram, setQrProgram] = useState<Program | null>(null);
  const qrRef = useRef<HTMLCanvasElement>(null);

  const handleDownloadQR = () => {
    if (!qrRef.current || !qrProgram) return;

    // 1. 도화지(Canvas)에 그려진 QR을 PNG 사진 데이터로 변환
    const canvas = qrRef.current;
    const pngUrl = canvas.toDataURL("image/png");

    // 2. 가상의 다운로드 버튼을 몰래 만들어서 클릭하게 만들기
    const downloadLink = document.createElement("a");
    downloadLink.href = pngUrl;
    downloadLink.download = `${qrProgram.title}_QR코드.png`; // 다운받을 파일 이름!
    
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };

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
        const { data: { session } } = await supabase.auth.getSession();
        const [progData, unitData, classData] = await Promise.all([
          getPrograms(),
          getUnitHierarchy('통합과학1'),
          session ? getMyClassrooms(session.user.id, 'teacher') : [] 
        ]);
        setAllPrograms(progData);
        setUnits(unitData);
        setMyClasses(classData);
      } catch (error) {
        console.error('데이터 로딩 실패:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

const handleAssign = async (classId: string) => {
    if (!selectedProgram) return;
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const { error } = await supabase
        .from('class_programs') // 테이블명 수정
        .insert([{
          classroom_id: classId,
          program_id: selectedProgram.id,
          // assigned_at은 DB에서 now()로 자동 입력되게 설정하면 됨
        }]);

      if (error) throw error;
      
      alert(`[${selectedProgram.title}]이 학급에 배정되었습니다.`);
      setIsModalOpen(false);
    } catch (error: any) {
      alert('이미 배정된 프로그램이거나 오류가 발생했습니다.');
    }
  };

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

const filteredPrograms = useMemo(() => {
    // 1. 기존 조건에 맞게 먼저 필터링
    const filtered = allPrograms.filter(p => {
      const matchSchool = selectedSchool === '전체' || p.school_level === selectedSchool;
      const matchSubject = selectedSubject === '전체' || p.subject === selectedSubject;
      const matchKeyword = p.title.toLowerCase().includes(appliedKeyword.toLowerCase()) || (p.description?.toLowerCase().includes(appliedKeyword.toLowerCase()) ?? false);
      
      const matchCategory = selectedCategories.length === 0 || 
        (p.category && Array.isArray(p.category) && p.category.some(c => selectedCategories.includes(c)));
      
      const matchType = selectedTypes.length === 0 || 
        (p.type && Array.isArray(p.type) && p.type.some(t => selectedTypes.includes(t)));
      
      const matchUnit = selectedSubUnit !== '전체' ? p.unit_id === units.find(u => u.title === selectedSubUnit)?.id
                        : selectedMainUnit !== '전체' ? p.unit_id === units.find(u => u.title === selectedMainUnit)?.id || units.filter(u => u.parent_id === units.find(mu => mu.title === selectedMainUnit)?.id).some(su => su.id === p.unit_id)
                        : true;

      return matchSchool && matchSubject && matchKeyword && matchCategory && matchType && matchUnit;
    });

    // 💡 2. 교과서 목차 순서대로 단원 ID 줄 세우기
    const orderedUnitIds: string[] = [];
    const mainUnits = units.filter(u => !u.parent_id); // 대단원만 고르기
    
    mainUnits.forEach(main => {
      orderedUnitIds.push(main.id);
      const subUnits = units.filter(u => u.parent_id === main.id);
      subUnits.forEach(sub => orderedUnitIds.push(sub.id));
    });

    // 💡 3. 완성된 목차 순서를 보고 프로그램 정렬하기
    return [...filtered].sort((a, b) => {
      // TypeScript 에러(ts2345) 방지를 위해 빈 문자열('') 대체 처리 포함
      const indexA = orderedUnitIds.indexOf(a.unit_id || '');
      const indexB = orderedUnitIds.indexOf(b.unit_id || '');
      
      const orderA = indexA !== -1 ? indexA : 99999;
      const orderB = indexB !== -1 ? indexB : 99999;
      
      // 1순위: 단원 순서대로 정렬
      if (orderA !== orderB) {
        return orderA - orderB;
      }
      // 2순위: 같은 단원 내에서는 가나다순 정렬
      return a.title.localeCompare(b.title);
    });
    
  }, [allPrograms, selectedSchool, selectedSubject, appliedKeyword, selectedCategories, selectedTypes, selectedMainUnit, selectedSubUnit, units]);

  const handleCheckboxChange = (value: string, state: string[], setState: React.Dispatch<React.SetStateAction<string[]>>) => {
    setState(state.includes(value) ? state.filter(item => item !== value) : [...state, value]);
  };

  const handleProgramClick = (pathUrl: string | null) => {
    if (pathUrl) {
      router.push(pathUrl);
    } else {
      alert('아직 준비 중인 프로그램입니다.');
    }
  };

  const categories = ['물리', '화학', '생명과학', '지구과학', '기타'];
  const types = ['시뮬레이션', '가상 실험', '학습용 게임'];

  return (
    <div className="min-h-screen bg-white font-sans text-black">
      <Header />
      
      <section style={{ backgroundColor: '#111827' }} className="pt-32 pb-16 px-6 flex justify-center w-full">
        <div className="max-w-6xl w-full">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h1 className="text-3xl font-black text-white mb-2 tracking-tight">학습 프로그램 관리</h1>
              <p className="text-gray-400 font-bold text-sm">학습 프로그램을 검색하고 학급에 배정하세요.</p>
            </div>
            <button onClick={() => window.location.reload()} className="flex items-center gap-2 text-gray-400 hover:text-white transition-all text-sm group font-black tracking-widest">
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
                  className="w-full pl-14 pr-6 py-5 rounded-2xl bg-white/5 border border-white/10 text-white text-lg focus:outline-none focus:border-sci-blue transition-all font-black"
                />
              </div>
              <button onClick={() => setAppliedKeyword(searchKeyword)} className="bg-sci-blue hover:bg-[#7AB0D4] text-white px-10 rounded-2xl font-black text-lg transition-all shadow-lg">검색</button>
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
                      <label className="text-gray-400 text-xs font-black ml-1 uppercase">{f.label}</label>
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
                  <label className="text-gray-400 text-xs font-black mb-4 block uppercase tracking-widest">분류</label>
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
                  <label className="text-gray-400 text-xs font-black mb-4 block uppercase tracking-widest">유형</label>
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
        <h2 className="text-2xl font-black mb-10 border-b pb-4 tracking-tighter">
          총 <span className="text-sci-blue">{loading ? '...' : filteredPrograms.length}</span>개의 프로그램
        </h2>
        <div className="grid grid-cols-1 gap-10">
          {filteredPrograms.map((item) => {
            const currentUnit = units.find(u => u.id === item.unit_id);
            const parentUnit = currentUnit?.parent_id ? units.find(u => u.id === currentUnit.parent_id) : null;
            const unitPathText = parentUnit ? `${parentUnit.title} > ${currentUnit?.title}` : currentUnit?.title || '미지정 단원';

            return (
              <div key={item.id}
              onClick={() => handleProgramClick(item.path_url)}
              className="flex flex-col md:flex-row bg-white border border-gray-100 rounded-[40px] overflow-hidden shadow-sm hover:shadow-xl transition-all group items-stretch min-h-[260px]">
                <div className="w-full md:w-[320px] bg-[#F3F4F6] relative overflow-hidden shrink-0">
                  {item.thumbnail_url ? (
                    <img src={item.thumbnail_url} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full" /> 
                  )}
                  <div className="absolute top-5 left-5 bg-black/40 backdrop-blur-md text-white text-[10px] px-3 py-1.5 rounded-full font-black uppercase">
                    {Array.isArray(item.type) ? item.type.join(', ') : item.type}
                  </div>
                </div>
                
                <div className="p-10 flex flex-col justify-center flex-1">
                  <div className="mb-4">
                    <span className="text-sci-blue/70 font-black text-xs uppercase tracking-widest">{item.subject} | {unitPathText}</span>
                    <h3 className="text-[28px] font-black mt-1 text-[#000] group-hover:text-sci-blue transition-colors leading-tight tracking-tighter">{item.title}</h3>
                  </div>
                  <p className="text-[#6B7280] text-sm font-bold leading-relaxed line-clamp-2 mb-8 max-w-2xl">
                    {item.description}
                  </p>

                  <div className="flex gap-4">
                    <button 
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setSelectedProgram(item); 
                        setIsModalOpen(true); 
                      }}
                      className="flex items-center gap-2 bg-[#000] hover:bg-sci-blue text-white px-8 py-4 rounded-[20px] font-black text-xs transition-all shadow-lg active:scale-95 tracking-widest"
                    >
                      <Users size={16} /> 우리 반에 배정하기
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation(); 
                        setQrProgram(item); // 어떤 프로그램의 QR인지 저장
                        setIsQrModalOpen(true); // QR 팝업 열기
                      }}
                      className="flex items-center gap-2 border-2 border-gray-100 text-gray-400 px-8 py-4 rounded-[20px] font-black text-xs hover:bg-gray-50 hover:text-black hover:border-black transition-all active:scale-95 tracking-widest"
                    >
                      <QrCode size={16} /> QR 보기
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-6 font-sans text-black">
          <div className="bg-white w-full max-w-md rounded-[45px] p-10 shadow-2xl relative">
            <button onClick={() => setIsModalOpen(false)} className="absolute right-8 top-8 text-gray-400 hover:text-black transition-colors"><X size={24} /></button>
            <h3 className="text-2xl font-black mb-2 tracking-tighter uppercase">학급 배정</h3>
            <p className="text-gray-500 font-bold text-sm mb-8 leading-relaxed">배정할 학급을 선택해 주세요.</p>
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {myClasses.length > 0 ? myClasses.map((cls) => (
                <button
                  key={cls.id} onClick={() => handleAssign(cls.id)}
                  className="w-full p-6 bg-gray-50 rounded-[25px] flex justify-between items-center group hover:bg-black transition-all active:scale-95"
                >
                  <span className="font-black text-gray-700 group-hover:text-white transition-colors tracking-tight">{cls.name}</span>
                  <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center group-hover:bg-sci-blue transition-colors shadow-sm">
                    <Check size={16} className="text-gray-300 group-hover:text-white" />
                  </div>
                </button>
              )) : (
                <div className="text-center py-10 font-black">
                  <p className="text-gray-400 mb-4 uppercase tracking-tighter">운영 중인 학급이 없습니다.</p>
                  <button onClick={() => router.push('/dashboard/teacher/class-management')} className="text-sci-blue underline underline-offset-4 text-sm">학급 생성하러 가기</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* --- 기존 학급 배정 모달 끝 --- */}

      {/* 💡 [추가] QR 코드 보기 모달 */}
      {isQrModalOpen && qrProgram && (
              <div 
                className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-6 font-sans text-black"
                onClick={() => setIsQrModalOpen(false)} // 배경 누르면 닫히게
              >
                <div 
                  className="bg-white w-full max-w-md rounded-[45px] p-10 shadow-2xl relative flex flex-col items-center"
                  onClick={(e) => e.stopPropagation()} // 모달 안쪽 누를 땐 안 닫히게
                >
                  <button onClick={() => setIsQrModalOpen(false)} className="absolute right-8 top-8 text-gray-400 hover:text-black transition-colors">
                    <X size={24} />
                  </button>
                  
                  <h3 className="text-2xl font-black mb-2 tracking-tighter uppercase text-center">QR 코드</h3>
                  <p className="text-gray-500 font-bold text-s mb-8 text-center">{qrProgram.title}</p>
                  
                  {/* 라이브러리가 큐알을 자동으로 그려주는 공간 */}
                  <div className="bg-white p-4 rounded-[30px] border-4 border-gray-50 shadow-sm mb-6">
                    <QRCodeCanvas
                      ref={qrRef}
                      value={`https://sciit.vercel.app${qrProgram.path_url}`} 
                      size={300}
                      bgColor={"#ffffff"}
                      fgColor={"#111827"} // SCIIT 테마 다크 네이비
                      level={"H"}
                      includeMargin={false}
                    />
                  </div>
                  <button
                    onClick={handleDownloadQR}
                    className="flex items-center justify-center gap-2 w-full bg-[#111827] text-white py-4 rounded-[20px] font-black text-sm hover:bg-sci-blue transition-all active:scale-95 mb-6 shadow-xl"
                  >
                    <Download size={18} /> QR 코드 이미지 저장
                  </button>

                  <p className="text-gray-400 text-sm font-bold text-center leading-relaxed">
                    카메라로 스캔하면<br/>해당 프로그램으로 바로 이동합니다.
                  </p>
                </div>
              </div>
            )}
    </div>
  );
}