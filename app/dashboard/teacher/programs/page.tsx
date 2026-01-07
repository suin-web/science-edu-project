'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { RotateCcw, Search, Check } from 'lucide-react';

export default function StudentProgramSearchPage() {
  // 1. DB에서 가져올 데이터 상태 !! 추후 수정 예정 !!
  const [dbData, setDbData] = useState([
    { id: 1, title: '지형 형성 시뮬레이터', school: '고등학교', subject: '통합과학1', unit: '3-1. ~~~', category: '지구과학', type: '시뮬레이션' }
  ]);

  // 드롭다운 항목 자동 생성
  // 실제 DB 연결 시: const schools = [...new Set(dbData.map(item => item.school))];로 수정 !!
  const getUniqueValues = (key: string) => ['전체', ...Array.from(new Set(dbData.map((item: any) => item[key])))];

  const categories = ['물리', '화학', '생물', '지구과학'];
  const types = ['시뮬레이션', '가상 실험', '학습용 게임'];

  return (
    <div className="min-h-screen bg-white">
      <Header />
      
      {/* 상단 필터 섹션 */}
      <section style={{ backgroundColor: '#111827' }} className="pt-32 pb-16 px-6 flex justify-center w-full">
        <div className="max-w-6xl w-full">
          <div className="flex justify-between items-end mb-8">
            <h1 className="text-3xl font-bold text-white">학습 프로그램 검색</h1>
            <button 
              onClick={() => window.location.reload()}
              className="flex items-center gap-2 text-gray-400 hover:text-white transition-all text-sm group"
            >
              <RotateCcw size={14} className="group-hover:rotate-[-45deg] transition-transform" />
              필터 초기화
            </button>
          </div>
          
          <div className="bg-white/5 backdrop-blur-xl rounded-[40px] p-10 border border-white/10 shadow-2xl">
            {/* 키워드 검색 */}
            <div className="relative mb-10">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={22} />
              <input 
                type="text" 
                placeholder="어떤 실험을 찾으시나요?" 
                className="w-full pl-14 pr-6 py-5 rounded-2xl bg-white/5 border border-white/10 text-white text-lg focus:outline-none focus:border-sci-blue transition-all"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              {/* 왼쪽: 드롭 옵션(학교급, 교과, 단원) */}
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { label: '학교급', key: 'school' },
                    { label: '교과', key: 'subject' },
                    { label: '단원', key: 'unit' }
                  ].map((filter) => (
                    <div key={filter.label} className="flex flex-col gap-2">
                      <label className="text-gray-400 text-xs font-bold ml-1">{filter.label}</label>
                      <select className="w-full p-4 rounded-xl bg-[#1a1f2e] border border-white/10 text-white focus:outline-none appearance-none cursor-pointer">
                        {getUniqueValues(filter.key).map(val => <option key={val}>{val}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* 오른쪽: 체크박스 옵션 (분류, 유형) */}
              <div className="flex flex-col md:flex-row gap-10 border-l border-white/10 pl-0 lg:pl-10">
                {/* 분류 체크박스 */}
                <div className="flex-1">
                  <label className="text-gray-400 text-xs font-bold mb-4 block uppercase tracking-widest">분류</label>
                  <div className="grid grid-cols-2 gap-3">
                    {categories.map((cat) => (
                      <label key={cat} className="flex items-center gap-3 cursor-pointer group">
                        <div className="relative flex items-center">
                          <input type="checkbox" className="peer appearance-none w-5 h-5 border border-white/20 rounded-md checked:bg-sci-blue checked:border-sci-blue transition-all" />
                          <Check className="absolute text-white opacity-0 peer-checked:opacity-100 transition-opacity left-0.5" size={16} />
                        </div>
                        <span className="text-gray-300 group-hover:text-white transition-colors text-sm">{cat}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* 유형 체크박스 */}
                <div className="flex-1">
                  <label className="text-gray-400 text-xs font-bold mb-4 block uppercase tracking-widest">유형</label>
                  <div className="flex flex-col gap-3">
                    {types.map((type) => (
                      <label key={type} className="flex items-center gap-3 cursor-pointer group">
                        <div className="relative flex items-center">
                          <input type="checkbox" className="peer appearance-none w-5 h-5 border border-white/20 rounded-md checked:bg-sci-blue checked:border-sci-blue transition-all" />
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

      {/* 하단 결과 섹션 */}
      <main className="max-w-6xl mx-auto py-16 px-6">
        <div className="flex justify-between items-end mb-10 border-b border-gray-200 pb-4">
          <h2 className="text-2xl font-bold text-black">총 <span className="text-sci-blue">2</span>개의 프로그램</h2>
        </div>

        <div className="grid grid-cols-1 gap-8">
          {[
            { title: '지형 형성 시뮬레이터', unit: '통합과학1 3-1', desc: '지형 변화 관찰 시뮬레이션' },
            { title: '효소 시뮬레이터', unit: '통합과학1 3-3', desc: '효소 활성도 실험' }
          ].map((item, idx) => (
            <div key={idx} className="flex flex-row bg-white border border-gray-100 rounded-[30px] overflow-hidden shadow-sm hover:shadow-md transition-all group">
              <div className="w-72 h-48 bg-gray-200 shrink-0 relative">
                <div className="absolute inset-0 flex items-center justify-center text-gray-400 font-bold">썸네일 이미지</div>
              </div>
              <div className="p-8 flex flex-col justify-center flex-1">
                <span className="text-sci-blue font-bold text-sm mb-2">{item.unit}</span>
                <h3 className="text-2xl font-bold mb-3 text-black group-hover:text-sci-blue transition-colors">{item.title}</h3>
                <p className="text-gray-500 mb-6">{item.desc}</p>
                
                {/* 교사 전용 하단 버튼: 학생용과 다른 부분 */}
                <div className="flex gap-3 mt-auto">
                  <button className="px-5 py-2 rounded-lg bg-sci-blue text-white font-bold text-sm">수업 활용하기</button>
                  <button className="px-5 py-2 rounded-lg border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50">상세 정보</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}