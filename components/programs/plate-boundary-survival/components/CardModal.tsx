'use client';

import React from 'react';

// 이 컴포넌트가 부모에게서 받을 데이터(Props) 타입 정의
interface CardModalProps {
  isOpen: boolean;       // 창이 열려있는지 여부
  type: 'chance' | 'disaster'; // 카드 종류
  title: string;         // 카드 이름
  description: string;   // 카드 효과 설명
  onClose: () => void;   // 닫기 버튼을 눌렀을 때 실행될 함수
}

export default function CardModal({ isOpen, type, title, description, onClose }: CardModalProps) {
  // isOpen이 false면 아무것도 안 그리고 숨김!
  if (!isOpen) return null;

  // 카드 종류에 따라 색상을 다르게 적용 (재해는 빨간색, 찬스는 노란색)
  const isDisaster = type === 'disaster';
  const borderColor = isDisaster ? 'border-red-500' : 'border-yellow-400';
  const bgColor = isDisaster ? 'bg-red-950/80' : 'bg-yellow-900/80';
  const textColor = isDisaster ? 'text-red-400' : 'text-yellow-400';

  return (
    // 배경을 어둡게 덮는 투명 레이어 (z-50으로 화면 맨 위로 올림)
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
      
      {/* 카드 본체 */}
      <div className={`w-80 p-8 rounded-2xl border-2 ${borderColor} ${bgColor} shadow-[0_0_30px_rgba(0,0,0,0.8)] flex flex-col items-center animate-bounce`}>
        <span className={`text-sm font-bold mb-2 ${textColor}`}>
          {isDisaster ? '⚠️ 재해 카드 발생' : '✨ 찬스 카드 획득'}
        </span>
        <h2 className="text-2xl font-extrabold text-white mb-4 text-center">{title}</h2>
        <p className="text-slate-200 text-center mb-8 leading-relaxed">
          {description}
        </p>
        
        <button 
          onClick={onClose}
          className="px-6 py-2 bg-[#0A0F1C] border border-slate-500 rounded-lg hover:bg-slate-800 text-white transition-colors"
        >
          확인
        </button>
      </div>

    </div>
  );
}