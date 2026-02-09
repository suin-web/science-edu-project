"use client";

import React from "react";
import { motion } from "framer-motion";

interface EnergyClickerProps {
  onEnergyClick: () => void;
  energyLevel: number;
  isReacted: boolean;
}

const EnergyClicker = ({ onEnergyClick, energyLevel, isReacted }: EnergyClickerProps) => {
  // 에너지가 임계점에 가까워질수록 색상을 붉게 변화시킴
  const getGaugeColor = () => {
    if (energyLevel > 80) return "bg-red-500 shadow-[0_0_20px_rgba(239,68,68,0.6)]";
    if (energyLevel > 40) return "bg-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.4)]";
    return "bg-blue-400";
  };

  return (
    <div className="bg-slate-800 p-6 rounded-xl shadow-lg border border-slate-700 flex flex-col items-center gap-6">
      <div className="w-full">
        <div className="flex justify-between mb-2">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Energy Gauge</span>
          <span className="text-xs font-mono text-slate-300">{Math.floor(energyLevel)}%</span>
        </div>
        
        {/* 에너지 게이지 바 */}
        <div className="w-full h-4 bg-slate-900 rounded-full overflow-hidden p-1 border border-slate-700">
          <motion.div
            className={`h-full rounded-full transition-colors duration-300 ${getGaugeColor()}`}
            initial={{ width: 0 }}
            animate={{ width: `${energyLevel}%` }}
            transition={{ type: "spring", bounce: 0, duration: 0.2 }}
          />
        </div>
      </div>

      {/* 클릭 영역 */}
      <motion.button
        whileTap={!isReacted ? { scale: 0.95 } : {}}
        onClick={onEnergyClick}
        disabled={isReacted}
        className={`relative w-32 h-32 rounded-full border-4 flex items-center justify-center transition-all
          ${isReacted 
            ? "border-slate-700 bg-slate-800 cursor-default" 
            : "border-blue-500 bg-slate-700 hover:bg-slate-600 active:border-yellow-400 shadow-xl"
          }`}
      >
        <div className="flex flex-col items-center text-center">
          <span className="text-2xl mb-1">⚡</span>
          <span className="text-xs font-black text-white uppercase tracking-tighter">
            {isReacted ? "분해 완료" : "CLICK!"}
          </span>
        </div>

        {/* 클릭 시 퍼지는 파동 효과 (애니메이션) */}
        {!isReacted && energyLevel > 0 && (
          <motion.div
            key={energyLevel} // 에너지 레벨이 바뀔 때마다 애니메이션 재생
            initial={{ scale: 0.8, opacity: 0.5 }}
            animate={{ scale: 1.5, opacity: 0 }}
            className="absolute inset-0 rounded-full border-2 border-yellow-400"
          />
        )}
      </motion.button>

      <p className="text-[10px] text-slate-500 text-center leading-relaxed">
        {isReacted 
          ? "에너지가 활성화 에너지 장벽을 넘었습니다." 
          : "클릭을 멈추면 에너지가 빠르게 소실됩니다!\n연타해서 언덕을 넘으세요."}
      </p>
    </div>
  );
};

export default EnergyClicker;