"use client";
import React from "react";
import { motion } from "framer-motion";

const ActivationEnergyGraph = ({ energyLevel, isBound, reduction, isReacted }: any) => {
  const width = 600;
  const height = 350;
  
  // 1. 좌표 설정 (수평선을 짧게, 언덕을 넓게)
  const reactantY = height - 120; // 반응물 에너지
  const productY = height - 60;   // 생성물 에너지
  const peakY_High = 50;          // 효소 없을 때 정점
  const peakY_Low = reactantY - (reactantY - peakY_High) * (1 - reduction); // 효소 있을 때

  const currentPeakY = isBound ? peakY_Low : peakY_High;

  // 2. 경로 지점 정의 (x축 조절: 평지 0~80, 언덕 80~520, 평지 520~600)
  const p0 = { x: 0, y: reactantY };
  const p1 = { x: 80, y: reactantY };    // 반응물 평지 끝
  const cp1 = { x: 180, y: reactantY };  // 상승 곡선 제어점 1
  const cp2 = { x: 220, y: currentPeakY };// 상승 곡선 제어점 2
  const p2 = { x: 300, y: currentPeakY }; // 언덕 정점
  const cp3 = { x: 380, y: currentPeakY };// 하강 곡선 제어점 1
  const cp4 = { x: 420, y: productY };    // 하강 곡선 제어점 2
  const p3 = { x: 520, y: productY };     // 생성물 평지 시작
  const p4 = { x: 600, y: productY };     // 최종 끝

  // 3. 베지어 곡선 공식 (점이 선을 완벽히 따라가게 함)
  const getBezier = (t: number, start: any, c1: any, c2: any, end: any) => {
    const x = Math.pow(1 - t, 3) * start.x + 3 * Math.pow(1 - t, 2) * t * c1.x + 3 * (1 - t) * Math.pow(t, 2) * c2.x + Math.pow(t, 3) * end.x;
    const y = Math.pow(1 - t, 3) * start.y + 3 * Math.pow(1 - t, 2) * t * c1.y + 3 * (1 - t) * Math.pow(t, 2) * c2.y + Math.pow(t, 3) * end.y;
    return { x, y };
  };

  // 점의 위치 계산
  const getPointPos = () => {
    if (isReacted) {
      // 반응 성공 시: 정점(p2)에서 생성물 평지(p3)로 하강
      return getBezier(1, cp3, cp3, cp4, p3); // 간단하게 끝점에 안착
    }
    // 평시: 반응물 평지 끝(p1)에서 정점(p2)까지 에너지 레벨(0~100)에 따라 이동
    return getBezier(energyLevel / 100, p1, cp1, cp2, p2);
  };

  const { x, y } = getPointPos();

  // SVG 경로 문자열
  const mainPath = `M ${p0.x} ${p0.y} L ${p1.x} ${p1.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${p2.x} ${p2.y} C ${cp3.x} ${cp3.y}, ${cp4.x} ${cp4.y}, ${p3.x} ${p3.y} L ${p4.x} ${p4.y}`;
  const ghostPath = `M ${p0.x} ${p0.y} L ${p1.x} ${p1.y} C ${cp1.x} ${reactantY}, ${220} ${peakY_High}, ${300} ${peakY_High} C ${380} ${peakY_High}, ${420} ${productY}, ${520} ${productY} L ${p4.x} ${p4.y}`;

  return (
    <div className="w-full h-full relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full drop-shadow-2xl">
        {/* 1. 배경 가이드 (원래 언덕 잔상) */}
        {isBound && (
          <path d={ghostPath} fill="none" stroke="#334155" strokeWidth="2" strokeDasharray="8,4" />
        )}

        {/* 2. 메인 활성화 에너지 곡선 */}
        <motion.path
          d={mainPath}
          fill="none"
          stroke={isBound ? "#10B981" : "#F87171"}
          strokeWidth="6"
          strokeLinecap="round"
          animate={{ d: mainPath }}
          transition={{ type: "spring", stiffness: 40, damping: 15 }}
        />

        {/* 3. 곡선을 타고 움직이는 점 */}
        <motion.circle
          cx={x}
          cy={y}
          r="13"
          fill={energyLevel > 90 ? "#ef4444" : "#fbbf24"}
          className="shadow-2xl"
          style={{ filter: "drop-shadow(0 0 8px rgba(251, 191, 36, 0.4))" }}
          animate={energyLevel > 0 && !isReacted ? { scale: [1, 1.15, 1] } : { scale: 1 }}
          transition={{ repeat: Infinity, duration: 0.3 }}
        />

        {/* 4. 라벨링 */}
        <text x="20" y={reactantY - 20} fill="#64748B" fontSize="12" fontWeight="bold">반응물</text>
        <text x="540" y={productY - 20} fill="#64748B" fontSize="12" fontWeight="bold">생성물</text>
      </svg>

      {/* 성공 시 축하 문구 (선택 사항) */}
      {isReacted && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-4 left-1/2 -translate-x-1/2 bg-emerald-500/20 border border-emerald-500/50 px-4 py-1 rounded-full"
        >
          <span className="text-emerald-400 text-xs font-bold uppercase tracking-widest">Reaction Complete!</span>
        </motion.div>
      )}
    </div>
  );
};

export default ActivationEnergyGraph;