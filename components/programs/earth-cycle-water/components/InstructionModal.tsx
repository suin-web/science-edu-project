"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// 💡 수정 1: isOpen 프롭스 추가
const InstructionModal = ({ isOpen, onClose }: ModalProps) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  return createPortal(
    // 💡 수정 2: 전체를 감싸는 Fragment(<>) 추가 및 style 분리
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            key="instruction-modal-bg"
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm px-4"
          >
            <motion.div 
              key="instruction-modal-content"
              initial={{ scale: 0.95, y: 10 }} 
              animate={{ scale: 1, y: 0 }} 
              exit={{ scale: 0.95, y: 10 }}
              className="bg-white rounded-[32px] shadow-2xl max-w-4xl w-full p-8 md:p-10 overflow-hidden relative flex flex-col max-h-[90vh]"
            >
              {/* 상단 포인트 컬러 바 */}
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-400 via-emerald-400 to-orange-400" />
              
              {/* ── 헤더 영역 ── */}
              <div className="text-center mb-8 shrink-0">
                <div className="inline-block px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black uppercase tracking-widest mb-3">
                  User Guide
                </div>
                <h2 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight">
                  지구 시스템 물의 순환
                </h2>
              </div>

              {/* ── 본문 스크롤 영역 ── */}
              <div className="overflow-y-auto pr-2 space-y-6 flex-1 text-slate-600 font-sans custom-scrollbar">
                
                {/* 1. 소개 (가로 전체) */}
                <section className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-2">
                    <span className="text-blue-500">🌍</span> 시뮬레이터 소개
                  </h3>
                  <p className="leading-relaxed text-sm">
                    이 프로그램은 태양 에너지와 중력, 그리고 인간 활동이 지구의 <b>기권(하늘), 수권(바다), 지권(땅)</b> 사이에서 물을 어떻게 이동시키는지 관찰하는 대화형 시뮬레이터입니다.
                  </p>
                </section>

                {/* 2. 조작법 & 미션 (2단 그리드) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  <section className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-3">
                      <span className="text-orange-500">🎛️</span> 하단 조작법
                    </h3>
                    <ul className="space-y-3 text-sm">
                      <li className="flex gap-2">
                        <span className="text-orange-500 font-bold w-5">🌡</span>
                        <span><b>온도:</b> 물의 증발량, 얼음 결빙, 해륙풍(바람 방향)을 결정합니다.</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-blue-400 font-bold w-5">☁</span>
                        <span><b>습도:</b> 대기가 품을 수 있는 수증기량을 조절하여 강수 확률을 높입니다.</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-emerald-500 font-bold w-5">🌲</span>
                        <span><b>식생:</b> 숲을 울창하게 만들어 지표 유출을 늦추고 증산 작용을 돕습니다.</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-slate-500 font-bold w-5">🏭</span>
                        <span><b>인간 활동:</b> 불투수면(콘크리트)을 늘려 지하수 침투를 막고 홍수를 유발합니다.</span>
                      </li>
                    </ul>
                  </section>

                  <section className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-3">
                      <span className="text-emerald-500">🎯</span> 미션 및 관찰
                    </h3>
                    <ul className="space-y-3 text-sm">
                      <li className="flex gap-2">
                        <span className="text-blue-500 font-bold shrink-0">☑️</span>
                        <span><b>미션 선택:</b> 우측 패널 상단의 버튼을 눌러 다양한 기후 시나리오를 해결해 보세요.</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-blue-500 font-bold shrink-0">☑️</span>
                        <span><b>돌발 퀴즈:</b> 미션 진행 중 특정 조건을 달성하면 과학 원리를 묻는 퀴즈가 등장합니다.</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-blue-500 font-bold shrink-0">☑️</span>
                        <span><b>입자 정보:</b> 화면 안의 물방울(입자)에 마우스를 올리면 현재 상태와 속도를 볼 수 있습니다.</span>
                      </li>
                    </ul>
                  </section>

                </div>

                {/* 3. 팁 (가로 전체) */}
                <section className="bg-blue-50 p-5 rounded-2xl border border-blue-100">
                  <h3 className="text-lg font-bold text-blue-800 flex items-center gap-2 mb-2">
                    <span className="text-yellow-500 text-xl">💡</span> 탐구 팁 : 도시 홍수 만들기
                  </h3>
                  <p className="leading-relaxed text-sm text-blue-900/80">
                    식물(🌲)과 인간 활동(🏭)을 동시에 끝까지 올려보세요. 산에는 자연이 버티고 있지만 해안가 평지는 공장지대로 변하며, 비가 올 때마다 빗물이 땅에 스며들지 못하고 바다로 폭포수처럼 쏟아지는 극단적인 현상을 관찰할 수 있습니다.
                  </p>
                </section>

              </div>

              {/* ── 하단 버튼 영역 ── */}
              <div className="mt-8 shrink-0">
                <button 
                  onClick={onClose}
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-lg hover:bg-slate-800 transition-all active:scale-[0.98]"
                >
                  탐구 시작하기
                </button>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 모달 내부 스크롤바를 예쁘게 만드는 CSS (AnimatePresence 밖으로 분리!) */}
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}</style>
    </>,
    document.body
  );
};

export default InstructionModal;