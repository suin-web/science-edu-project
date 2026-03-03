"use client";

import React from "react";
import { motion } from "framer-motion";

interface GraphProps {
  energyLevel: number;
  isBound: boolean;
  reduction: number;
  isReacted: boolean;
}

const ActivationEnergyGraph = ({ energyLevel, isBound, reduction, isReacted }: GraphProps) => {
  const width = 600;
  const height = 400;
  const axisX = 65; 
  const axisY = height - 60;
  const reactantY = axisY - 120; 
  const productY = axisY - 40;   
  const peakY_High = 60; 
  
  const peakY_Low = reactantY - (reactantY - peakY_High) * (1 - (reduction || 0.35));
  const currentPeakY = isBound ? peakY_Low : peakY_High;

  const getPath = (peakY: number) => 
    `M ${axisX} ${reactantY} L 140 ${reactantY} C 220 ${reactantY}, 220 ${peakY}, 300 ${peakY} C 380 ${peakY}, 380 ${productY}, 460 ${productY} L ${width - 20} ${productY}`;

  const getBezier = (t: number, start: any, c1: any, c2: any, end: any) => {
    const x = Math.pow(1 - t, 3) * start.x + 3 * Math.pow(1 - t, 2) * t * c1.x + 3 * (1 - t) * Math.pow(t, 2) * c2.x + Math.pow(t, 3) * end.x;
    const y = Math.pow(1 - t, 3) * start.y + 3 * Math.pow(1 - t, 2) * t * c1.y + 3 * (1 - t) * Math.pow(t, 2) * c2.y + Math.pow(t, 3) * end.y;
    return { x, y };
  };

  const { x, y } = isReacted 
    ? getBezier(1, {x:380, y:currentPeakY}, {x:420, y:productY}, {x:420, y:productY}, {x:460, y:productY})
    : getBezier(energyLevel / 100, {x:140, y:reactantY}, {x:200, y:reactantY}, {x:240, y:currentPeakY}, {x:300, y:currentPeakY});

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#94A3B8" />
        </marker>
      </defs>
      <line x1={axisX} y1={axisY} x2={axisX} y2="20" stroke="#94A3B8" strokeWidth="2" markerEnd="url(#arrow)" />
      <line x1={axisX} y1={axisY} x2={width-10} y2={axisY} stroke="#94A3B8" strokeWidth="2" markerEnd="url(#arrow)" />

      {/* ✅ 복구된 축 이름 */}
      <text x="30" y="35" fill="#64748B" fontSize="12" fontWeight="bold" style={{ writingMode: 'vertical-rl' }}>에너지</text>
      <text x={width - 80} y={axisY + 30} fill="#64748B" fontSize="12" fontWeight="bold">반응의 진행</text>

      <path d={getPath(peakY_High)} fill="none" stroke="#F87171" strokeWidth="2" strokeDasharray="5,5" opacity="0.2" />

      <motion.path 
        d={getPath(currentPeakY)} fill="none" 
        stroke={isBound ? "#10B981" : "#F87171"} 
        strokeWidth="5" strokeLinecap="round" animate={{ d: getPath(currentPeakY) }} 
      />

      <motion.circle cx={x} cy={y} r="12" fill={energyLevel > 85 ? "#EF4444" : "#FBBF24"} className="drop-shadow-lg" />
      <text x={axisX + 10} y={reactantY - 15} fill="#475569" fontSize="11" fontWeight="bold">반응물</text>
      <text x={width - 100} y={productY - 15} fill="#475569" fontSize="11" fontWeight="bold">생성물</text>
    </svg>
  );
};

export default ActivationEnergyGraph;