// components/programs/element-battle/ElementCard.tsx
import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';

interface ElementProps {
  element: any;
  isSelected?: boolean;
}

export default function ElementCard({ element, isSelected }: ElementProps) {
  // 1. 드래그 가능하게 설정
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: element.id,
    data: element, // 카드 데이터를 드래그 시 전달
  });

  // 드래그 중인 위치 계산
  const style = {
    transform: CSS.Translate.toString(transform),
  };

  const isMetal = element.type === 'metal';
  const themeColor = isMetal ? 'border-orange-400 bg-orange-900/20' : 'border-blue-400 bg-blue-900/20';
  const selectedStyle = isSelected ? 'border-yellow-400 scale-105 shadow-[0_0_15px_rgba(250,204,21,0.5)]' : '';

  return (
    <div 
      ref={setNodeRef} // 드래그 대상 연결
      style={style}    // 위치 스타일 적용
      {...listeners}   // 마우스 클릭/드래그 감지
      {...attributes}  // 웹 접근성 속성
      className={`w-28 h-40 border-2 rounded-xl flex flex-col p-2 shadow-lg transition-shadow cursor-grab active:cursor-grabbing ${themeColor} ${selectedStyle}`}
    >
      <div className="flex justify-between items-start pointer-events-none">
        <span className="text-xl font-black italic">{element.symbol}</span>
        <div className="flex flex-wrap w-6 gap-0.5 justify-end">
          {[...Array(element.valenceElectrons)].map((_, i) => (
            <div key={i} className="w-1.5 h-1.5 rounded-full bg-yellow-300" />
          ))}
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center pointer-events-none">
        <span className="text-xs font-bold text-slate-300">{element.name}</span>
      </div>
    </div>
  );
}