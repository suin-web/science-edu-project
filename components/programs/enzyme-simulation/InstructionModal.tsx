//온보딩 화면

"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const InstructionModal = ({ isOpen, onClose }: ModalProps) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm px-4"
        >
          <motion.div 
            initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
            className="bg-white rounded-[32px] shadow-2xl max-w-lg w-full p-10 overflow-hidden relative"
          >
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-400 to-emerald-400" />
            
            <div className="text-center mb-8">
              <div className="inline-block px-3 py-1 bg-blue-50 text-blue-500 rounded-full text-[10px] font-black uppercase tracking-widest mb-3">User Guide</div>
              <h2 className="text-3xl font-black text-slate-800 tracking-tight">효소 작용 실험 가이드</h2>
            </div>

            <div className="space-y-6 mb-10">
              <GuideStep num={1} color="bg-orange-100 text-orange-500" title="반응물 선택 및 반응 시도">
                효소 결합 전 떠다니는 반응물을 연속 탭하여 반응을 시도해보세요.
              </GuideStep>
              <GuideStep num={2} color="bg-blue-100 text-blue-500" title="효소 결합 (촉매 반응)">
                하단 효소를 드래그하여 반응물과 반응시켜, 활성화에너지 변화에 주목해보세요.
              </GuideStep>
              <GuideStep num={3} color="bg-emerald-100 text-emerald-500" title="생성물 확인">
                반응 활성 100%가 되면 반응물이 생성물로 분해됩니다.
              </GuideStep>
            </div>

            <button 
              onClick={onClose}
              className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-lg hover:bg-slate-800 transition-all active:scale-[0.98]"
            >
              시작하기
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// 내부 보조 컴포넌트
const GuideStep = ({ num, color, title, children }: any) => (
  <div className="flex gap-4">
    <div className={`w-10 h-10 shrink-0 ${color} rounded-2xl flex items-center justify-center font-black`}>{num}</div>
    <div>
      <h4 className="font-bold text-slate-800">{title}</h4>
      <p className="text-sm text-slate-500 leading-relaxed">{children}</p>
    </div>
  </div>
);

export default InstructionModal;