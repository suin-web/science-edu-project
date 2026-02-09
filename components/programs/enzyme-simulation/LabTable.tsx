"use client";
import React from "react";
import { motion, AnimatePresence } from "framer-motion";

const LabTable = ({ onSubstrateClick, onBind, isBound, isReacted, selectedEnzyme }: any) => {
  const enzymeList = [
    { id: 'eA', name: '효소 A', shape: 'triangle', color: '#ef4444', reduction: 0.7 },
    { id: 'eB', name: '효소 B', shape: 'circle', color: '#3b82f6', reduction: 0.5 },
  ];

  return (
    <div className="relative w-full h-full bg-slate-900/40 rounded-3xl border border-slate-800 overflow-hidden z-10">
      {/* 둥둥 떠다니는 기질들 (반응 중이 아닐 때만) */}
      <AnimatePresence>
        {!isBound && [1, 2, 3].map(i => (
          <motion.div 
            key={i}
            className="absolute w-14 h-14 bg-yellow-500 rounded-xl cursor-pointer z-20 flex items-center justify-center border-t-4 border-slate-950"
            style={{ left: `${20 * i}%`, top: `${20 * i + 10}%` }}
            animate={{ y: [0, -10, 0] }}
            transition={{ repeat: Infinity, duration: 2 + i, ease: "easeInOut" }}
            onClick={(e) => {
              e.stopPropagation(); // 클릭 이벤트 전파 방지
              onSubstrateClick();
            }}
          />
        ))}
      </AnimatePresence>

      {/* 하단 효소 트레이 (드래그 결합) */}
      {!isBound && (
        <div className="absolute bottom-6 w-full flex justify-center gap-6 z-30">
          {enzymeList.map(e => (
            <motion.div
              key={e.id} drag dragSnapToOrigin
              whileDrag={{ scale: 1.2, zIndex: 50 }}
              onDragEnd={(_, info) => {
                // 좌표 기반이 아닌 오프셋 기반으로 넉넉하게 체크
                if (Math.abs(info.offset.y) > 100) onBind(e);
              }}
              className="w-16 h-12 flex items-center justify-center font-bold text-[10px] cursor-grab active:cursor-grabbing shadow-xl"
              style={{ backgroundColor: e.color, borderRadius: e.shape === 'triangle' ? '100% 100% 0 0' : '50% 50% 0 0' }}
            >
              {e.name}
            </motion.div>
          ))}
        </div>
      )}

      {/* 결합 및 분해 연출 */}
      {isBound && (
        <div className="absolute inset-0 flex items-center justify-center z-40">
          <AnimatePresence mode="wait">
            {!isReacted ? (
              <motion.div 
                key="complex"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.2, opacity: 0 }}
                onClick={onSubstrateClick}
                className="relative cursor-pointer group"
              >
                <div className="w-20 h-20 bg-yellow-500 rounded-xl border-2 border-white/20 shadow-2xl" />
                <div 
                  className="absolute -top-6 left-5 w-10 h-10 border-b-2 border-slate-950"
                  style={{ backgroundColor: selectedEnzyme?.color, borderRadius: selectedEnzyme?.shape === 'triangle' ? '100% 100% 0 0' : '50% 50% 0 0' }} 
                />
                <motion.div animate={{ opacity: [0.2, 0.6, 0.2] }} transition={{ repeat: Infinity, duration: 1 }} className="absolute -inset-2 border-2 border-blue-400 rounded-2xl" />
              </motion.div>
            ) : (
              <motion.div key="reaction" className="relative flex items-center justify-center">
                {/* 튕겨 나가는 생성물 파편 효과 */}
                <motion.div 
                  initial={{ x: 0, y: 0, opacity: 1 }}
                  animate={{ x: -200, y: 150, rotate: -180, opacity: 0 }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="w-10 h-8 bg-orange-400 rounded-full absolute z-50 shadow-lg"
                />
                <motion.div 
                  initial={{ x: 0, y: 0, opacity: 1 }}
                  animate={{ x: 200, y: 150, rotate: 180, opacity: 0 }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="w-10 h-8 bg-orange-600 rounded-full absolute z-50 shadow-lg"
                />
                
                {/* 효소는 그 자리에 남음 (재사용성 강조) */}
                <motion.div 
                  initial={{ scale: 1.5 }}
                  animate={{ scale: 1 }}
                  className="w-12 h-10 shadow-md"
                  style={{ backgroundColor: selectedEnzyme?.color, borderRadius: selectedEnzyme?.shape === 'triangle' ? '100% 100% 0 0' : '50% 50% 0 0' }} 
                />
                <motion.p initial={{ scale: 0 }} animate={{ scale: [0, 1.2, 1] }} className="absolute -top-20 text-emerald-400 font-black text-2xl drop-shadow-lg whitespace-nowrap">반응 완료! (분해됨)</motion.p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default LabTable;