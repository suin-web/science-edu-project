import React from 'react';
import { motion } from 'framer-motion';
import { ElementData, PlacedElement } from './types';

interface AtomTileProps {
  element: ElementData | PlacedElement;
  isStable?: boolean;
  onDragStart?: (e: React.DragEvent, element: ElementData) => void;
}

const AtomTile: React.FC<AtomTileProps> = ({ element, isStable, onDragStart }) => {
  // 1. 전하 상태 판별 (금속의 이온화 확인용)
  const ionCharge = 'ionCharge' in element ? element.ionCharge : 0;
  const ionChargeSign = ionCharge > 0 ? '+' : ionCharge < 0 ? '-' : '';

  /**
   * 개선된 루이스 전자점식(Lewis Dot Structure) 렌더링
   * 안정화 후에도 전자 배치 정보를 유지하여 교육적 효과를 높입니다.
   */
  const renderDots = () => {
    const dots = [];
    
    // 옥텟 규칙 기반의 8개 표준 위치 (더 정밀한 간격 조정)
    const positions = [
      { t: '2px', l: '28px' }, { b: '2px', l: '28px' }, // 상, 하 1
      { t: '28px', l: '2px' }, { t: '28px', r: '2px' }, // 좌, 우 1
      { t: '6px', l: '22px' }, { b: '6px', l: '22px' }, // 상, 하 쌍
      { t: '22px', l: '6px' }, { t: '22px', r: '6px' }, // 좌, 우 쌍
    ];

    // 원자가 전자가 8개가 된 상태(안정화)에서는 모든 점(8개)을 렌더링
    const displayCount = isStable ? 8 : element.valenceElectrons;
    
    // 금속 원소(예: Na)가 안정화(이온화)되었다면 전자를 잃었으므로 점을 0개로 표시
    const finalCount = element.type === 'metal' && isStable ? 0 : displayCount;

    for (let i = 0; i < finalCount; i++) {
      dots.push(
        <motion.div 
          key={i} 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          // 결합에 참여하여 안정한 상태가 되면 전자의 색상을 변경 (빨강 -> 남색)
          className={`absolute w-2 h-2 rounded-full ${isStable ? 'bg-indigo-400' : 'bg-red-500'} shadow-sm z-10`}
          style={{
            top: positions[i].t,
            bottom: positions[i].b,
            left: positions[i].l,
            right: positions[i].r
          }}
        />
      );
    }
    return dots;
  };

  return (
    <motion.div 
      draggable={!!onDragStart}
      onDragStart={(e: any) => {
        if (onDragStart) {
          onDragStart(e as React.DragEvent, element as ElementData);
        }
      }}
      layout
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ 
        scale: isStable ? 1.05 : 1, 
        opacity: 1,
        boxShadow: isStable ? "0 0 20px rgba(79, 70, 229, 0.3)" : "0 2px 4px rgba(0,0,0,0.05)"
      }}
      className={`
        relative w-16 h-16 flex items-center justify-center transition-all duration-300
        ${onDragStart ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}
        ${isStable ? 'ring-4 ring-indigo-400 z-30' : 'border border-slate-200'}
      `}
      style={{ 
        backgroundColor: element.color,
        borderRadius: element.type === 'metal' ? '8px' : '50%',
      }}
    >
      {/* 원소 기호 */}
      <span className={`font-black text-xl select-none z-20 ${isStable ? 'text-indigo-900' : 'text-slate-700'}`}>
        {element.id}
      </span>
      
      {/* 루이스 전자점 레이어 (안정화 후에도 정보 유지) */}
      <div className="absolute inset-0">
        {renderDots()}
      </div>

      {/* 이온 결합 시 전하 표시 (+, -) */}
      <motion.div 
        initial={{ scale: 0 }}
        animate={{ scale: ionChargeSign ? 1 : 0 }}
        className={`absolute -top-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shadow-md border-2 border-white z-40
          ${ionChargeSign === '+' ? 'bg-blue-500 text-white' : 'bg-rose-500 text-white'}
        `}
      >
        {ionChargeSign}
      </motion.div>

      {/* 안정화 성공 시 부드러운 오라 애니메이션 */}
      {isStable && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-[-6px] border-2 border-indigo-200 rounded-full animate-pulse pointer-events-none"
        />
      )}
    </motion.div>
  );
};

export default AtomTile;