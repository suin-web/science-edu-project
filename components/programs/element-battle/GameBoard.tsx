import React, { useState } from 'react';
import AtomTile from './AtomTile';
import BondOverlay from './BondOverlay';
import { GridMap, Bond, ElementData, PlacedElement } from './types';

interface Props {
  grid: GridMap;
  bonds: Bond[];
  onDropElement: (x: number, y: number, data: ElementData) => void;
}

/**
 * SKIIT: Octet Connect 게임 보드 컴포넌트
 * 원자를 배치하고 결합 상태를 시각화하는 메인 영역입니다.
 */
const GameBoard: React.FC<Props> = ({ grid, bonds, onDropElement }) => {
  const [hover, setHover] = useState<string | null>(null);

  /**
   * 화학적 고증이 반영된 안정성(옥텟/듀엣 규칙) 판정
   * 보드판 위에서 원자의 테두리 효과를 결정합니다.
   */
  const isElementStable = (el: PlacedElement) => {
    // 1. 수소(H): 전자가 2개(공유 1쌍 또는 음이온)일 때 안정
    if (el.id === 'H') {
      return el.sharedPairs === 1 || el.ionCharge === -1;
    }
    
    // 2. 비활성 기체: 항상 안정
    if (el.type === 'noble-gas') return true;

    // 3. 금속(Na 등): 원자가 전자를 모두 잃어 이온화되었을 때 안정
    if (el.type === 'metal') {
      return el.ionCharge === el.valenceElectrons;
    }

    // 4. 일반 비금속: 옥텟 규칙(8전자) 만족 시 안정
    const effectiveElectrons = el.valenceElectrons - el.ionCharge + el.sharedPairs;
    return effectiveElectrons === 8;
  };

  return (
    /* 보드 전체를 감싸는 네모 박스 컨테이너 */
    <div className="relative p-10 bg-white rounded-[3rem] shadow-xl shadow-slate-200/50 border border-slate-100">
      
      {/* 원자 간 결합선 렌더링 레이어 */}
      <BondOverlay bonds={bonds as any} cellSize={64} gap={12} />
      
      {/* 8x6 격자 영역 */}
      <div className="grid grid-cols-8 grid-rows-6 gap-3 relative z-20">
        {Array.from({ length: 48 }).map((_, i) => {
          const x = i % 8;
          const y = Math.floor(i / 8);
          const el = grid[`${x},${y}`];
          const isHovered = hover === `${x},${y}`;

          return (
            <div 
              key={`${x}-${y}`} 
              // 드래그 앤 드롭 이벤트 핸들러
              onDragOver={(e) => { 
                e.preventDefault(); 
                setHover(`${x},${y}`); 
              }}
              onDragLeave={() => setHover(null)}
              onDrop={(e) => { 
                e.preventDefault(); 
                setHover(null); 
                
                // [에러 방지] 드롭된 데이터가 유효한지 확인 후 파싱합니다.
                const jsonData = e.dataTransfer.getData("application/json");
                if (jsonData) {
                  try {
                    const data = JSON.parse(jsonData);
                    onDropElement(x, y, data); 
                  } catch (error) {
                    console.error("JSON 파싱 오류:", error);
                  }
                }
              }}
              /* 개별 격자 칸 스타일: 평소에는 점선, 호버 시 하이라이트 */
              className={`
                w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-200
                ${el ? '' : 'border border-dashed border-slate-200 bg-slate-50/20'}
                ${isHovered && !el ? 'bg-indigo-50 border-solid border-indigo-200 ring-2 ring-indigo-100 scale-95' : ''}
              `}
            >
              {el && (
                <AtomTile 
                  element={el as PlacedElement} 
                  isStable={isElementStable(el as PlacedElement)} 
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default GameBoard;