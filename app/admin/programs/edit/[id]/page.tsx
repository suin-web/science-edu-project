'use client';







import React, { useState, useEffect, useMemo } from 'react';



import { useRouter, useParams } from 'next/navigation';



import { supabase } from '@/lib/supabaseClient';



import { getUnitHierarchy, getPrograms } from '@/lib/api'; // getUnitHierarchy로 변경



import { ArrowLeft, Check } from 'lucide-react';







export default function AdminProgramEdit() {



  const router = useRouter();



  const { id } = useParams();



 



  const [units, setUnits] = useState<any[]>([]);



  const [allPrograms, setAllPrograms] = useState<any[]>([]);



  const [loading, setLoading] = useState(true);



  const [updating, setUpdating] = useState(false);







  const [formData, setFormData] = useState({



    title: '',



    description: '',



    subject: '',        



    school_level: '',



    category: '',        



    type: '',            



    unit_id: '',                



    thumbnail_url: '',          



    path_url: '',              



  });







  const [selectedMainUnit, setSelectedMainUnit] = useState('전체');







  const categories = ['물리', '화학', '생물', '지구과학', '기타'];



  const types = ['시뮬레이션', '가상 실험', '학습용 게임'];







  useEffect(() => {



    async function fetchData() {



      try {



        setLoading(true);



        const [progRes, allProgData] = await Promise.all([




          supabase.from('programs').select('*').eq('id', id).maybeSingle(),



          getPrograms()



        ]);







        if (progRes.data) {



          setFormData(progRes.data);



          setAllPrograms(allProgData);



        }



      } catch (error) {



        console.error(error);



      } finally {



        setLoading(false);



      }



    }



    fetchData();



  }, [id]);







  // 단원 로드 로직: getUnitHierarchy를 사용하여 계층 구조 보장



  useEffect(() => {



    if (!formData.subject) return;







    async function loadUnits() {



      // 과목 이름을 '통합과학1'과 같은 형식으로 전달하거나 DB에 맞는 값 전달



      const unitData = await getUnitHierarchy(formData.subject);



      setUnits(unitData || []);



     



      // 초기 로드 시 현재 지정된 unit_id를 기반으로 대단원 자동 선택



      if (formData.unit_id && unitData) {



        const currentUnit = unitData.find((u: any) => u.id === formData.unit_id);



        if (currentUnit?.parent_id) {



          const parent = unitData.find((u: any) => u.id === currentUnit.parent_id);



          setSelectedMainUnit(parent?.title || '전체');



        } else {



          setSelectedMainUnit(currentUnit?.title || '전체');



        }



      }



    }



    loadUnits();



  }, [formData.subject, formData.unit_id]);







  const schoolOptions = useMemo(() => ['전체', ...Array.from(new Set(allPrograms.map(p => p.school_level).filter(Boolean)))], [allPrograms]);



 



  const subjectOptions = useMemo(() => {



    const filtered = formData.school_level === '전체' || !formData.school_level



      ? allPrograms



      : allPrograms.filter(p => p.school_level === formData.school_level);



    return ['전체', ...Array.from(new Set(filtered.map(p => p.subject).filter(Boolean)))];



  }, [allPrograms, formData.school_level]);







  // 대단원 필터: parent_id가 없는 데이터만 추출



  const mainUnitOptions = useMemo(() => {



    if (!formData.subject || formData.subject === '전체') return ['전체'];



    return ['전체', ...units.filter(u => !u.parent_id).map(u => u.title)];



  }, [units, formData.subject]);







  // 중단원 필터: 선택된 대단원을 부모로 가지는 데이터만 추출



  const subUnitOptions = useMemo(() => {



    if (selectedMainUnit === '전체') return [];



    const mainUnitObj = units.find(u => u.title === selectedMainUnit);



    return units.filter(u => u.parent_id === mainUnitObj?.id);



  }, [units, selectedMainUnit]);







  const handleSubmit = async (e: React.FormEvent) => {



    e.preventDefault();



    setUpdating(true);



    try {



      const { error } = await supabase



        .from('programs')



        .update({



          ...formData,



          path_url: formData.path_url || '',



          thumbnail_url: formData.thumbnail_url || ''



        })



        .eq('id', id);







      if (error) throw error;



      alert('성공적으로 수정되었습니다.');



      router.push('/admin/programs');



    } catch (err) {



      alert('저장 중 오류가 발생했습니다.');



    } finally {



      setUpdating(false);



    }



  };







  if (loading) return <div className="p-20 text-center font-black">데이터를 불러오는 중입니다...</div>;







  return (



    <div className="max-w-4xl mx-auto p-10 bg-white shadow-2xl rounded-[45px] my-10 border border-gray-100 font-sans text-black">



      <div className="flex justify-between items-end mb-10">



        <div>



          <h1 className="text-4xl font-black tracking-tighter uppercase mb-2">프로그램 정보 수정</h1>



          <p className="text-gray-500 font-bold text-lg">콘텐츠의 분류와 상세 내용을 관리합니다.</p>



        </div>



        <button onClick={() => router.back()} className="flex items-center gap-2 text-base font-black text-gray-400 hover:text-black transition-all pb-1">



          <ArrowLeft size={18} /> 돌아가기



        </button>



      </div>



     



      <form onSubmit={handleSubmit} className="space-y-8">



        {/* 계층형 필터 섹션 */}



        <div className="bg-gray-50 p-8 rounded-[35px] border border-gray-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">



          <div className="flex flex-col gap-2">



            <label className="text-gray-400 text-[10px] font-black ml-1 uppercase">학교급</label>



            <select value={formData.school_level} onChange={e => setFormData({...formData, school_level: e.target.value})} className="p-4 rounded-xl border border-gray-200 font-black text-sm outline-none focus:border-black transition-all cursor-pointer">



              {schoolOptions.map(o => <option key={o} value={o}>{o === 'high' ? '고등학교' : o === 'middle' ? '중학교' : o}</option>)}



            </select>



          </div>







          <div className="flex flex-col gap-2">



            <label className="text-gray-400 text-[10px] font-black ml-1 uppercase">교과</label>



            <select value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value, unit_id: ''})} className="p-4 rounded-xl border border-gray-200 font-black text-sm outline-none focus:border-black transition-all cursor-pointer">



              {subjectOptions.map(o => <option key={o} value={o}>{o}</option>)}



            </select>



          </div>







          <div className="flex flex-col gap-2">



            <label className="text-gray-400 text-[10px] font-black ml-1 uppercase">대단원</label>



            <select value={selectedMainUnit} onChange={e => { setSelectedMainUnit(e.target.value); setFormData({...formData, unit_id: ''}); }} className="p-4 rounded-xl border border-gray-200 font-black text-sm outline-none focus:border-black transition-all cursor-pointer">



              {mainUnitOptions.map(o => <option key={o} value={o}>{o}</option>)}



            </select>



          </div>







          <div className="flex flex-col gap-2">



            <label className="text-gray-400 text-[10px] font-black ml-1 uppercase">중단원</label>



            <select value={formData.unit_id} onChange={e => setFormData({...formData, unit_id: e.target.value})} className="p-4 rounded-xl border border-gray-200 font-black text-sm outline-none focus:border-black transition-all cursor-pointer" disabled={selectedMainUnit === '전체'}>



              <option value="">중단원 선택</option>



              {subUnitOptions.map(u => <option key={u.id} value={u.id}>{u.title}</option>)}



            </select>



          </div>



        </div>







        {/* 분류 및 유형 선택 섹션 - 글씨 크기 확대 */}



        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-gray-50 p-8 rounded-[35px] border border-gray-100">



          <div>



            <label className="text-gray-400 text-[11px] font-black mb-6 block uppercase tracking-widest">분류 (카테고리)</label>



            <div className="grid grid-cols-2 gap-4">



              {categories.map((cat) => (



                <label key={cat} className="flex items-center gap-3 cursor-pointer group">



                  <div className="relative flex items-center">



                    <input type="radio" name="category" checked={formData.category === cat} onChange={() => setFormData({...formData, category: cat})} className="peer appearance-none w-6 h-6 border-2 border-gray-300 rounded-md checked:bg-black checked:border-black transition-all" />



                    <Check className="absolute text-white opacity-0 peer-checked:opacity-100 left-1" size={18} />



                  </div>



                  <span className="text-black font-black text-base">{cat}</span>



                </label>



              ))}



            </div>



          </div>



          <div>



            <label className="text-gray-400 text-[11px] font-black mb-6 block uppercase tracking-widest">유형 (프로그램 타입)</label>



            <div className="flex flex-col gap-4">



              {types.map((type) => (



                <label key={type} className="flex items-center gap-3 cursor-pointer group">



                  <div className="relative flex items-center">



                    <input type="radio" name="type" checked={formData.type === type} onChange={() => setFormData({...formData, type: type})} className="peer appearance-none w-6 h-6 border-2 border-gray-300 rounded-md checked:bg-black checked:border-black transition-all" />



                    <Check className="absolute text-white opacity-0 peer-checked:opacity-100 left-1" size={18} />



                  </div>



                  <span className="text-black font-black text-base">{type}</span>



                </label>



              ))}



            </div>



          </div>



        </div>







        {/* 상세 정보 입력 섹션 */}



        <div className="space-y-6 pt-6 border-t border-gray-100">



          <div className="flex flex-col gap-2">



            <label className="text-gray-400 text-[10px] font-black ml-1 uppercase">프로그램 제목</label>



            <input value={formData.title || ''} placeholder="제목을 입력하세요" required className="w-full p-5 bg-gray-50 rounded-[25px] font-black text-xl outline-none border-2 border-transparent focus:border-black transition-all" onChange={e => setFormData({...formData, title: e.target.value})} />



          </div>



         



          <div className="flex flex-col gap-2">



            <label className="text-gray-400 text-[10px] font-black ml-1 uppercase">상세 설명</label>



            <textarea value={formData.description || ''} placeholder="설명을 입력하세요" rows={4} className="w-full p-5 bg-gray-50 rounded-[25px] font-bold text-lg outline-none border-2 border-transparent focus:border-black transition-all resize-none" onChange={e => setFormData({...formData, description: e.target.value})} />



          </div>







          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">



            <div className="flex flex-col gap-2">



              <label className="text-gray-400 text-[10px] font-black ml-1 uppercase">실행 경로 (URL)</label>



              <input value={formData.path_url || ''} placeholder="경로를 입력하세요" required className="w-full p-4 bg-gray-50 rounded-2xl font-black text-sm outline-none border-2 border-transparent focus:border-black transition-all" onChange={e => setFormData({...formData, path_url: e.target.value})} />



            </div>



            <div className="flex flex-col gap-2">



              <label className="text-gray-400 text-[10px] font-black ml-1 uppercase">썸네일 이미지 주소 (URL)</label>



              <div className="space-y-3">



                <input value={formData.thumbnail_url || ''} placeholder="이미지 주소를 입력하세요" className="w-full p-4 bg-gray-50 rounded-2xl font-black text-sm outline-none border-2 border-transparent focus:border-black transition-all" onChange={e => setFormData({...formData, thumbnail_url: e.target.value})} />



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



          <button type="button" onClick={() => router.back()} className="flex-1 bg-gray-100 text-gray-500 p-6 rounded-[30px] font-black text-lg transition-all hover:bg-gray-200">취소</button>



          <button type="submit" disabled={updating} className="flex-[2] bg-black text-white p-6 rounded-[30px] font-black text-lg tracking-widest shadow-xl hover:bg-gray-800 active:scale-[0.98] transition-all disabled:opacity-50">



            {updating ? '처리 중...' : '수정 완료'}



          </button>



        </div>



      </form>



    </div>



  );



}