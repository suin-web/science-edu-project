// components/programs/element-battle/BondOverlay.tsx

import React from 'react';
import { motion } from 'framer-motion';
import { Bond } from './types';

interface Props {
  bonds: Record<string, Bond>;
  cellSize: number;
  gap: number;
}

const BondOverlay: React.FC<Props> = ({ bonds, cellSize, gap }) => {
  // 좌표를 화면 픽셀 위치로 변환하는 함수
  const getCenter = (coord: number) => coord * (cellSize + gap) + cellSize / 2 + 16;

  return (
    <svg className="absolute inset-0 pointer-events-none w-full h-full z-10 overflow-visible">
      <defs>
        {/* 이온 결합용 그라디언트 (에너지 흐름 표현) */}
        <linearGradient id="ionicGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#60A5FA" stopOpacity="0" />
          <stop offset="50%" stopColor="#60A5FA" stopOpacity="1" />
          <stop offset="100%" stopColor="#60A5FA" stopOpacity="0" />
        </linearGradient>
      </defs>

      {Object.values(bonds).map((bond) => {
        const x1 = getCenter(bond.from.x);
        const y1 = getCenter(bond.from.y);
        const x2 = getCenter(bond.to.x);
        const y2 = getCenter(bond.to.y);

        // 1. 이온 결합 (Ionic Bond) 연출: "정전기적 인력"
        if (bond.type === 'ionic') {
          return (
            <g key={bond.id}>
              {/* 결합선 대신 두 원자 사이의 강한 인력 장(Field) 표현 */}
              <motion.line
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.8 }}
                transition={{ duration: 0.3 }}
                x1={x1} y1={y1} x2={x2} y2={y2}
                stroke="url(#ionicGrad)"
                strokeWidth="12"
                strokeLinecap="round"
              />
              {/* 전자가 이동한 후의 전기적 스파크 효과 */}
              <motion.line
                x1={x1} y1={y1} x2={x2} y2={y2}
                stroke="#DBEAFE" // 아주 밝은 파랑
                strokeWidth="2"
                strokeDasharray="5,15"
                animate={{ strokeDashoffset: [-20, 0] }}
                transition={{ repeat: Infinity, duration: 0.5, ease: "linear" }}
              />
            </g>
          );
        }

        // 2. 공유 결합 (Covalent Bond) 연출: "전자 공유 구름"
        if (bond.type === 'covalent') {
          return (
            <g key={bond.id}>
              {/* 두 원자가 궤도를 공유하는 듯한 굵고 부드러운 선 */}
              <motion.line
                initial={{ pathLength: 0, strokeWidth: 0 }}
                animate={{ pathLength: 1, strokeWidth: 8 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                x1={x1} y1={y1} x2={x2} y2={y2}
                stroke="#F87171" // 부드러운 빨강
                strokeLinecap="round"
                className="opacity-60"
              />
              {/* 공유 전자쌍이 두 원자 사이를 뱅글뱅글 도는 애니메이션 */}
              <motion.circle
                r="4"
                fill="#FFEB3B" // 노란색 전자
                animate={{
                  cx: [x1, x2, x1], // 왕복 운동
                  cy: [y1, y2, y1],
                }}
                transition={{
                  duration: 2, // 1주기 시간
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              />
               <motion.circle
                r="4"
                fill="#FFEB3B" // 노란색 전자 (반대 방향)
                animate={{
                  cx: [x2, x1, x2],
                  cy: [y2, y1, y2],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              />
            </g>
          );
        }
        return null;
      })}
    </svg>
  );
};

export default BondOverlay;