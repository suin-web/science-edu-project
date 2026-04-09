'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';

import { RotateCcw, Search, Check, QrCode, X, Download } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

import { getPrograms, getUnitHierarchy } from '@/lib/api';

import { Database } from '@/types/database.types';



type Program = Database['public']['Tables']['programs']['Row'];

type Unit = Database['public']['Tables']['units']['Row'];



export default function StudentProgramSearchPage() {
  const router = useRouter();
  const [allPrograms, setAllPrograms] = useState<Program[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchKeyword, setSearchKeyword] = useState('');

  const [appliedKeyword, setAppliedKeyword] = useState('');

  const [selectedSchool, setSelectedSchool] = useState('전체');

  const [selectedSubject, setSelectedSubject] = useState('전체');

  const [selectedMainUnit, setSelectedMainUnit] = useState('전체');

  const [selectedSubUnit, setSelectedSubUnit] = useState('전체');

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);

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

    // 💡 2. 진짜 교과서 목차 순서대로 단원 ID 줄 세우기!
    // (API가 order_index로 정렬해 준 걸 바탕으로 부모-자식 관계를 묶어줍니다)
    const orderedUnitIds: string[] = [];
    const mainUnits = units.filter(u => !u.parent_id); // 대단원만 쏙 골라내기
    
    mainUnits.forEach(main => {
      orderedUnitIds.push(main.id); // 대단원 줄 세우고
      // 그 대단원 밑에 속한 중단원들을 찾아서 바로 뒤에 줄 세우기
      const subUnits = units.filter(u => u.parent_id === main.id);
      subUnits.forEach(sub => orderedUnitIds.push(sub.id));
    });

    // 💡 3. 완성된 목차 순서표(orderedUnitIds)를 보고 프로그램들 정렬하기
    return [...filtered].sort((a, b) => {
      // 이 프로그램의 단원이 목차에서 몇 번째 줄에 있는지 확인
      const indexA = orderedUnitIds.indexOf(a.unit_id || '');
      const indexB = orderedUnitIds.indexOf(b.unit_id || '');
      
      // 단원이 지정 안 된 애들은 맨 뒤(99999)로 보내기
      const orderA = indexA !== -1 ? indexA : 99999;
      const orderB = indexB !== -1 ? indexB : 99999;
      
      // 1순위: 단원 순서대로 정렬
      if (orderA !== orderB) {
        return orderA - orderB;
      }
      // 2순위: 같은 단원 안에 있는 프로그램끼리는 이름(가나다) 순으로 예쁘게 정렬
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

    <div className="min-h-screen bg-white font-sans">

      <Header />

     

      <section style={{ backgroundColor: '#111827' }} className="pt-32 pb-16 px-6 flex justify-center w-full">

        <div className="max-w-6xl w-full">

          <div className="flex justify-between items-end mb-8">

            <h1 className="text-3xl font-bold text-white tracking-tight">학습 프로그램 검색</h1>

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

                  placeholder="어떤 실험을 찾으시나요?"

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

                      <label className="text-gray-400 text-xs font-bold ml-1">{f.label}</label>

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

                <div className="flex-1 text-sans">

                  <label className="text-gray-400 text-xs font-bold mb-4 block uppercase tracking-widest">분류</label>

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

                  <label className="text-gray-400 text-xs font-bold mb-4 block uppercase tracking-widest">유형</label>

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

            // 현재 단원의 부모(대단원) 정보 찾기

            const parentUnit = currentUnit?.parent_id ? units.find(u => u.id === currentUnit.parent_id) : null;

           

            // 계층 텍스트 구성: 대단원 > 중단원

            const unitPathText = parentUnit

              ? `${parentUnit.title} > ${currentUnit?.title}`

              : currentUnit?.title || '미지정 단원';



            return (

              <div key={item.id}
              onClick={() => handleProgramClick(item.path_url)}
              className="flex flex-col md:flex-row bg-white border border-gray-100 rounded-[40px] overflow-hidden shadow-sm hover:shadow-xl transition-all group cursor-pointer items-stretch min-h-[240px]">

                <div className="w-full md:w-[320px] bg-[#F3F4F6] relative overflow-hidden shrink-0">

                  {item.thumbnail_url ? (

                    <img src={item.thumbnail_url} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />

                  ) : (

                    <div className="w-full h-full" />

                  )}

                  <div className="absolute top-5 left-5 bg-black/40 backdrop-blur-md text-white text-[10px] px-3 py-1.5 rounded-full font-bold uppercase">
                    {Array.isArray(item.type) ? item.type.join(', ') : item.type}
                  </div>
                </div>

               

                <div className="p-10 flex flex-col justify-center flex-1">
                  <span className="text-sci-blue/70 font-semibold text-sm mb-2">
                    {item.subject} | {unitPathText}
                  </span>
                  <h3 className="text-[28px] font-bold mb-4 text-[#4B5563] group-hover:text-sci-blue transition-colors leading-tight tracking-tight">{item.title}</h3>
                  {/* 💡 [수정] 아래 설명 밑부분 여백(mb-6)을 주고, QR 버튼을 추가했어! */}
                  <p className="text-[#6B7280] text-lg leading-relaxed line-clamp-3 max-w-2xl mb-6">{item.description}</p>
                  
                  {/* 💡 [추가] QR 버튼 영역 */}
                  <div className="mt-auto">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation(); // 카드 전체 클릭(페이지 이동) 방지!
                        setQrProgram(item);
                        setIsQrModalOpen(true);
                      }}
                      className="inline-flex items-center gap-2 bg-gray-100 text-gray-500 px-6 py-3 rounded-[20px] font-bold text-sm hover:bg-black hover:text-white transition-all active:scale-95"
                    >
                      <QrCode size={18} /> QR 코드로 접속
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

        </div>

      </main>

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