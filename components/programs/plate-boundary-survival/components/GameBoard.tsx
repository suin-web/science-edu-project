'use client';

import React, { useState } from 'react';
import BuildMenuModal from './BuildMenuModal'; // 새로 만든 건설 메뉴 가져오기

const GRID_SIZE = 10;
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;

export default function GameBoard() {
  const [cells, setCells] = useState<string[]>(Array(TOTAL_CELLS).fill(''));
  
  // 모달창 상태 관리
  const [isBuildMenuOpen, setIsBuildMenuOpen] = useState(false);
  const [selectedCell, setSelectedCell] = useState<number | null>(null);

  // 셀 클릭 시 모달 열기
  const handleCellClick = (index: number) => {
    setSelectedCell(index);
    setIsBuildMenuOpen(true);
  };

  // 모달에서 건물 선택 시 셀에 표시하기
  const handleBuild = (buildingName: string) => {
    if (selectedCell !== null) {
      const newCells = [...cells];
      newCells[selectedCell] = buildingName; // 해당 타일에 건물 이름 저장
      setCells(newCells);
    }
    setIsBuildMenuOpen(false); // 창 닫기
  };

  return (
    <>
      <div className="relative w-full max-w-[500px] aspect-square bg-[#0B101E] border-2 border-slate-700 rounded-xl p-3 shadow-2xl flex items-center justify-center">
        <div className="w-full h-full grid grid-cols-10 grid-rows-10 gap-1">
          {cells.map((cell, index) => (
            <div
              key={index}
              onClick={() => handleCellClick(index)}
              className="w-full h-full bg-[#1A233A] border border-slate-700/60 rounded-sm hover:bg-[#2A3655] hover:border-cyan-400/80 transition-all cursor-pointer flex items-center justify-center"
            >
              {/* 건물이 지어졌으면 점 대신 건물 이름 앞글자 표시 */}
              {cell && <span className="text-xs font-bold text-cyan-300">{cell.substring(0, 2)}</span>}
            </div>
          ))}
        </div>
      </div>

      {/* 건설 메뉴 팝업창 렌더링 */}
      <BuildMenuModal 
        isOpen={isBuildMenuOpen} 
        cellIndex={selectedCell} 
        onClose={() => setIsBuildMenuOpen(false)} 
        onBuild={handleBuild}
      />
    </>
  );
}