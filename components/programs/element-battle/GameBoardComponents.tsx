// components/programs/element-battle/GameBoardComponents.tsx
import { useDroppable } from '@dnd-kit/core';

// 괄호 안의 { isOver } 부분이 '통로' 역할을 합니다.
export function BondingZone({ isOver }: { isOver: boolean }) {
  const { setNodeRef } = useDroppable({ id: 'bonding-zone' });

  return (
    <div 
      ref={setNodeRef}
      className={`w-full max-w-2xl h-64 border-2 rounded-3xl flex items-center justify-center transition-all duration-300 ${
        isOver ? 'bg-blue-500/20 border-blue-400 scale-105' : 'bg-blue-900/10 border-blue-500/20'
      }`}
    >
      <p className={`font-bold ${isOver ? 'text-blue-300' : 'text-blue-300/50'}`}>
        {isOver ? '여기에 놓으세요!' : '카드를 드래그하여 결합 시도'}
      </p>
    </div>
  );
}