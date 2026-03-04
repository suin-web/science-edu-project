"use client";

import React, { useState } from 'react';
import VolumetricFlask from './tools/volume/VolumetricFlask';

// 카테고리 및 도구 데이터 정의
const MEASUREMENT_CATEGORIES = [
  {
    id: 'volume',
    label: '부피',
    tools: [
      { id: 'flask', name: '부피 플라스크', description: '용액의 부피를 정확하게 측정할 때 사용하는 도구' },
      { id: 'dropper', name: '스포이드', description: '적은 양의 액체를 옮길 때 사용하는 도구입니다.' },
      { id: 'pipette', name: '피펫', description: '액체의 부피를 아주 정밀하게 측정하여 옮기는 도구입니다.' },
    ]
  },
  {
    id: 'mass',
    label: '질량',
    tools: [
      { id: 'electronic_scale', name: '전자저울' },
      { id: 'spring_scale', name: '용수철저울' },
    ]
  },
  {
    id: 'temperature',
    label: '온도',
    tools: [
      { id: 'glass_thermometer', name: '유리막대 온도계' },
      { id: 'digital_thermometer', name: '디지털 온도계' },
    ]
  },
  {
    id: 'length',
    label: '길이',
    tools: [
      { id: 'ruler', name: '자' },
      { id: 'caliper', name: '캘리퍼스' },
    ]
  }
];

export default function ExperimentMain() {
  const [activeCategory, setActiveCategory] = useState(MEASUREMENT_CATEGORIES[0].id);
  const [activeTool, setActiveTool] = useState<string | null>(null);

  // 현재 선택된 카테고리 객체 찾기
  const currentCategory = MEASUREMENT_CATEGORIES.find(c => c.id === activeCategory);
  const currentToolInfo = currentCategory?.tools.find(t => t.id === activeTool);

  // 선택된 도구에 따라 컴포넌트를 렌더링하는 함수 (추후 연결)
  const renderToolComponent = () => {
    if (!activeTool) return (
      <div className="h-full flex flex-col items-center justify-center text-slate-400 p-10 text-center">
        <div className="text-4xl mb-4">🔬</div>
        <p>위에서 학습할 실험 도구를 선택해 주세요.</p>
      </div>
    );

    switch (activeTool) {
          case 'flask': return <VolumetricFlask />;
          default:
            return (
              <div className="h-full flex items-center justify-center bg-slate-50 rounded-xl border-2 border-dashed border-slate-300">
                <p className="text-slate-500 font-medium">[{activeTool}] 시뮬레이션 준비 중입니다.</p>
              </div>
            );
        }

    return (
      <div className="h-full flex items-center justify-center bg-slate-50 rounded-xl border-2 border-dashed border-slate-300">
        <p className="text-slate-500 font-medium">[{activeTool}] 시뮬레이션 컴포넌트가 들어갈 자리입니다.</p>
      </div>
    );
  };

  return (
    // 상단 헤더 가림 현상 방지를 위해 pt-20 (또는 pt-24) 유지
    <div className="flex flex-col mt-10 min-h-[750px] bg-white pt-7 rounded-2xl shadow-sm">
      
      {/* 1. 메인 타이틀 */}
      <div className="px-8 pb-4 border-b border-slate-200">
        <h1 className="text-3xl font-extrabold text-slate-800">기본량 측정하기</h1>
        <p className="text-slate-500 mt-2">기본량을 측정하는 다양한 실험 도구의 올바른 사용법을 익혀봅시다.</p>
      </div>

      {/* 2. 대분류 탭 (부피, 질량, 온도, 길이) */}
      <div className="flex px-8 mt-1 space-x-2 border-b border-slate-200">
        {MEASUREMENT_CATEGORIES.map(category => (
          <button
            key={category.id}
            onClick={() => {
              setActiveCategory(category.id);
              setActiveTool(null); // 카테고리가 바뀌면 선택된 도구 초기화
            }}
            className={`px-6 py-3 font-bold text-lg transition-colors border-b-4 ${
              activeCategory === category.id 
                ? 'border-blue-600 text-blue-600' 
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            {category.label}
          </button>
        ))}
      </div>

      {/* 3. 소분류 버튼 (선택된 카테고리의 도구들) */}
      <div className="bg-slate-50 px-8 py-4 flex flex-wrap gap-3 border-b border-slate-200">
        {currentCategory?.tools.map(tool => (
          <div key={tool.id} className="flex flex-col items-center">
            <button
              onClick={() => setActiveTool(tool.id)}
              className={`px-5 py-2 rounded-full font-medium transition-all shadow-sm ${
                activeTool === tool.id
                  ? 'bg-blue-600 text-white ring-2 ring-blue-300 ring-offset-1'
                  : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
              }`}
            >
              {tool.name}
            </button>
          </div>
        ))}
      </div>

      {/* 4. 시뮬레이션 및 미션 영역 */}
      <div className="flex-grow p-6 bg-slate-100 relative">
        <div className="absolute inset-6 bg-white rounded-2xl shadow-inner border border-slate-200 overflow-hidden">
          {renderToolComponent()}
        </div>
      </div>

    </div>
  );
}