'use client';

import React, { useState, useEffect } from 'react';
import { useGameLogic } from '@/components/programs/element-battle/useGameLogic';
import GameBoard from '@/components/programs/element-battle/GameBoard';
import AtomTile from '@/components/programs/element-battle/AtomTile';
import CompoundStorage from '@/components/programs/element-battle/CompoundStorage';
import { ElementData, PlacedElement } from '@/components/programs/element-battle/types';

export default function ElementBattlePage() {
  const { grid, bonds, score, collection, placeElement } = useGameLogic();
  const [elements, setElements] = useState<ElementData[]>([]);
  const [hand, setHand] = useState<ElementData[]>([]);

  useEffect(() => {
    fetch('/data/programs/element-battle/elements.json')
      .then((res) => res.json())
      .then((data) => {
        setElements(data.elements);
        const initialHand = Array.from({ length: 5 }).map(() => 
          data.elements[Math.floor(Math.random() * data.elements.length)]
        );
        setHand(initialHand);
      });
  }, []);

  const refreshHand = () => {
    if (elements.length === 0) return;
    setHand(Array.from({ length: 5 }).map(() => elements[Math.floor(Math.random() * elements.length)]));
  };

  const handleDragStart = (e: React.DragEvent, data: ElementData) => {
    e.dataTransfer.setData("application/json", JSON.stringify(data));
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDropElement = (x: number, y: number, data: ElementData) => {
    placeElement(x, y, data);
    setHand(prev => {
      const newHand = [...prev];
      const index = newHand.findIndex(el => el.id === data.id);
      if (index !== -1) {
        newHand[index] = elements[Math.floor(Math.random() * elements.length)];
      }
      return newHand;
    });
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] flex flex-col items-center">
      {/* 상단 바 가림 방지: pt-32로 여백 확보 */}
      <div className="w-full pt-32 pb-12 px-8 max-w-[1400px]">
        
        {/* 제목 섹션 */}
        <header className="mb-12 text-left px-4">
          <h1 className="text-5xl font-black text-slate-900 tracking-tight mb-3">
            SCIIT: Octet Connect
          </h1>
          <p className="text-slate-500 text-lg font-medium">
            원자를 연결하여 안정한 상태(옥텟 규칙)를 만드세요!
          </p>
        </header>

        {/* 메인 그리드 레이아웃: 좌(보드, 손패) / 우(점수, 저장소) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_350px] gap-12 items-start">
          
          {/* 왼쪽 컬럼: 보드 + 손패 */}
          <div className="flex flex-col gap-10">
            {/* 게임 보드 영역 (왼쪽 위) */}
            <div className="bg-white p-8 rounded-[3rem] shadow-xl shadow-slate-200/50 border border-slate-100 flex justify-center items-center">
              {/* bonds 에러 해결: Map 데이터를 배열로 변환하여 전달 */}
              <GameBoard 
                grid={grid} 
                bonds={Object.values(bonds)} 
                onDropElement={handleDropElement} 
              />
            </div>

            {/* 원소 손패 영역 (왼쪽 아래) */}
            <section className="bg-white/40 backdrop-blur-xl p-10 rounded-[3rem] border border-white shadow-lg">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">Your Atoms</h2>
                <button 
                  onClick={refreshHand}
                  className="flex items-center gap-2 px-4 py-2 bg-white text-indigo-600 rounded-full text-xs font-bold shadow-sm hover:shadow-md transition-all active:scale-95 border border-indigo-50"
                >
                  🔄 시약 재공급
                </button>
              </div>
              <div className="flex justify-center gap-6">
                {hand.map((el, i) => (
                  <div key={`${el.id}-${i}`} className="hover:-translate-y-3 transition-transform duration-300">
                    <AtomTile element={el as PlacedElement} onDragStart={handleDragStart} />
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* 오른쪽 컬럼: 점수 + 저장소 */}
          <div className="flex flex-col gap-8 sticky top-32">
            {/* 점수 기록 (오른쪽 위) */}
            <div className="bg-indigo-600 p-8 rounded-[2.5rem] shadow-lg shadow-indigo-200 flex flex-col items-center justify-center text-white">
              <span className="text-indigo-100 font-bold uppercase text-xs tracking-widest mb-2">Stability Score</span>
              <span className="text-6xl font-black">{score}</span>
            </div>

            {/* 화합물 저장소 (오른쪽 아래) */}
            <aside className="bg-white rounded-[2.5rem] shadow-xl border border-slate-50 overflow-hidden flex-1">
              <CompoundStorage collection={collection} />
            </aside>
          </div>

        </div>
      </div>
    </main>
  );
}