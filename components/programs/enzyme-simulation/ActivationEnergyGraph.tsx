"use client";

import React from "react";
import { motion } from "framer-motion";
import { EnzymeType } from "./types";

interface GraphProps {
  type: EnzymeType;
  baseEa: number;    // ✅ 이제 실제로 로직에 사용됩니다.
  energyLevel: number;
  isBound: boolean;
  reduction: number;
  isReacted: boolean;
}

// ✅ 타입별 고유 설정 (반응물/생성물 위치 및 곡선 곡률)
// 컴포넌트 외부로 빼서 관리하는 것이 깔끔합니다.
const GRAPH_CONFIG: Record<EnzymeType, { reactantOffset: number; productOffset: number; controlX: number }> = {
  '1': { reactantOffset: 120, productOffset: 40, controlX: 80 },  // 카탈레이스: 표준
  '2': { reactantOffset: 140, productOffset: 60, controlX: 120 }, // 아밀레이스: 완만함
  '3': { reactantOffset: 100, productOffset: 20, controlX: 50 },  // 펩신: 가파름
};

const ActivationEnergyGraph = ({ type='1', baseEa=80, energyLevel=0, isBound=false, reduction=0.38, isReacted=false }: GraphProps) => {
  const width = 600;
  const height = 400;
  const axisX = 65; 
  const axisY = height - 60;
  const AXIS_COLOR = "#334155";

  // ✅ 선택된 타입에 따른 설정값 가져오기
  const specs = GRAPH_CONFIG[type as EnzymeType] || GRAPH_CONFIG['1'];
  const reactantY = axisY - specs.reactantOffset; 
  const productY = axisY - specs.productOffset; 
  const controlX = specs.controlX;

  // ✅ [중요] baseEa를 사용하여 고점을 계산합니다. (이제 빨간줄 안 뜸!)
  const safeBaseEa = baseEa || 80;
  const peakY_High = reactantY - safeBaseEa; 
  
  // 촉매 효율 반영 (애니메이션 목표값)
  const peakY_Low = reactantY - (safeBaseEa * (1 - (reduction || 0.35)));
  const currentPeakY = isBound ? peakY_Low : peakY_High;

  // ✅ 타입별 가변 경로 생성 함수 (백틱 내 줄바꿈 제거로 안정성 확보)
  const getPath = (peakY: number) => 
    `M ${axisX} ${reactantY} L 140 ${reactantY} ` +
    `C ${140 + controlX} ${reactantY}, ${300 - controlX} ${peakY}, 300 ${peakY} ` +
    `C ${300 + controlX} ${peakY}, ${460 - controlX} ${productY}, 460 ${productY} ` +
    `L ${width - 20} ${productY}`;

  // 좌표 계산(반응물 공)
  const getBezier = (t: number, start: any, c1: any, c2: any, end: any) => {
    const x = Math.pow(1 - t, 3) * start.x + 3 * Math.pow(1 - t, 2) * t * c1.x + 3 * (1 - t) * Math.pow(t, 2) * c2.x + Math.pow(t, 3) * end.x;
    const y = Math.pow(1 - t, 3) * start.y + 3 * Math.pow(1 - t, 2) * t * c1.y + 3 * (1 - t) * Math.pow(t, 2) * c2.y + Math.pow(t, 3) * end.y;
    return { x, y };
  };

  // 공의 실시간 위치
  const { x, y } = isReacted 
    ? getBezier(1, {x:300, y:currentPeakY}, {x:300 + controlX, y:currentPeakY}, {x:460 - controlX, y:productY}, {x:460, y:productY})
    : getBezier(energyLevel / 100, {x:140, y:reactantY}, {x:140 + controlX, y:reactantY}, {x:300 - controlX, y:currentPeakY}, {x:300, y:currentPeakY});

  const getBallColor = () => {
    if (isReacted) return "#10B981";
    if (energyLevel > 80) return "#EF4444";
    if (energyLevel > 40) return "#FBBF24";
    return "#10B981";
  };

  const arrowX = 300;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill={AXIS_COLOR} />
        </marker>
        <marker id="arrow-ea-end" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" orient="auto">
          <path d="M 10 5 L 0 0 V 10 z" fill={AXIS_COLOR} />
        </marker>
        <marker id="arrow-ea-start" viewBox="0 0 10 10" refX="0" refY="5" markerWidth="8" markerHeight="8" orient="auto">
          <path d="M 0 5 L 10 0 V 10 z" fill={AXIS_COLOR} />
        </marker>
      </defs>

      <line x1={axisX} y1={axisY} x2={axisX} y2="20" stroke={AXIS_COLOR} strokeWidth="2" markerEnd="url(#arrow)" />
      <line x1={axisX} y1={axisY} x2={width-10} y2={axisY} stroke={AXIS_COLOR} strokeWidth="2" markerEnd="url(#arrow)" />

      <text x="30" y="35" fill={AXIS_COLOR} fontSize="12" fontWeight="bold" style={{ writingMode: 'vertical-rl' }}>에너지</text>
      <text x={width - 80} y={axisY + 30} fill={AXIS_COLOR} fontSize="12" fontWeight="bold">반응의 진행</text>

      <path d={getPath(peakY_High)} fill="none" stroke="#F87171" strokeWidth="2" strokeDasharray="5,5" opacity="0.1" />

      <motion.path 
        d={getPath(currentPeakY)} 
        fill="none" 
        stroke={isBound ? "#3B82F6" : "#F87171"} 
        strokeWidth="6" strokeLinecap="round" 
        animate={{ d: getPath(currentPeakY) }} 
        transition={{ duration: 0.8, ease: "easeInOut" }}
      />

      <text x={axisX + 10} y={reactantY - 15} fill="#475569" fontSize="11" fontWeight="bold">반응물</text>
      <text x={width - 100} y={productY - 15} fill="#475569" fontSize="11" fontWeight="bold">생성물</text>

      <g style={{ opacity: isBound ? 0.2 : 0.5, transition: 'opacity 0.5s' }}>
        <line x1={axisX} y1={reactantY} x2={arrowX} y2={reactantY} stroke={AXIS_COLOR} strokeWidth="1" strokeDasharray="4,4" />
        <line x1={axisX} y1={peakY_High} x2={arrowX} y2={peakY_High} stroke={AXIS_COLOR} strokeWidth="1" strokeDasharray="4,4" />
      </g>

      {isBound && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 0.6 }}>
          <line x1={axisX} y1={peakY_Low} x2={arrowX} y2={peakY_Low} stroke={AXIS_COLOR} strokeWidth="1" strokeDasharray="4,4" />
        </motion.g>
      )}

      <g style={{ opacity: isBound ? 0.3 : 1, transition: 'opacity 0.5s' }}>
        <line x1={arrowX} y1={reactantY} x2={arrowX} y2={peakY_High} stroke={AXIS_COLOR} strokeWidth="2" markerEnd="url(#arrow-ea-end)" markerStart="url(#arrow-ea-start)" />
        <text x={arrowX + 10} y={(reactantY + peakY_High) / 2} fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinejoin="round" fontSize="10" fontWeight="900" className="select-none">효소가 없을 때의 활성화에너지</text>
        <text 
          x={arrowX + 10} 
          y={(reactantY + peakY_High) / 2} 
          fill={AXIS_COLOR} // 원래 글자 색상
          fontSize="10" 
          fontWeight="900" 
          className="select-none"
        >
          효소가 없을 때의 활성화에너지
        </text>
      </g>

      {isBound && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <line x1={arrowX} y1={reactantY} x2={arrowX} y2={peakY_Low} stroke={AXIS_COLOR} strokeWidth="2.5" markerEnd="url(#arrow-ea-end)" markerStart="url(#arrow-ea-start)" />
          <text x={arrowX + 10} y={(reactantY + peakY_Low) / 2} fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinejoin="round" fontSize="10" fontWeight="900" className="select-none">효소가 있을 때의 활성화에너지</text>
          <text 
            x={arrowX + 10} 
            y={(reactantY + peakY_Low) / 2} 
            fill="#3B82F6" // 파란색
            fontSize="10" 
            fontWeight="900" 
            className="select-none"
          >
            효소가 있을 때의 활성화에너지
          </text>
        </motion.g>
      )}

      <motion.circle cx={x} cy={y} r="14" fill={getBallColor()} className="drop-shadow-xl" animate={{ fill: getBallColor() }} />
    </svg>
  );
};

export default ActivationEnergyGraph;