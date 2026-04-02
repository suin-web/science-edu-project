//입자 물리 시스템, 기질 특이성 로직, 반응 후 분해 시스템

"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { Enzyme, Substrate, FloatingEnzyme, EnzymeType } from "./types";

interface LabTableProps {
  scale: number; // 부모의 CSS scale 값 (모바일=1, PC=계산값)
  isMobile: boolean;
  onShowGlobalMessage: (text: string, type: 'warn' | 'info' | 'success') => void;
  focusedSubstrateId: string | null;
  setFocusedSubstrateId: (id: string | null) => void;
  onSubstrateClick: () => void;
  activeSubstrate: Substrate | null;
  setActiveSubstrate: (s: Substrate | null) => void;
  isReacted: boolean;
}

const LabTable = ({
  scale,
  isMobile,
  onShowGlobalMessage,
  focusedSubstrateId,
  setFocusedSubstrateId,
  onSubstrateClick,
  activeSubstrate,
  setActiveSubstrate,
  isReacted,
}: LabTableProps) => {
  const [particles, setParticles] = useState<Substrate[]>([]);
  const [floatingEnzymes, setFloatingEnzymes] = useState<FloatingEnzyme[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);
  const focusTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [draggedEnzymeId, setDraggedEnzymeId] = useState<string | null>(null);

  const BASE_PATH = "/images/programs/enzyme-simulation";

  const [localMessage, setLocalMessage] = useState<{ text: string; type: 'warn' | 'info' } | null>(null);
  const localMessageTimerRef = useRef<NodeJS.Timeout | null>(null);

  const showLocalMessage = (text: string, type: 'warn' | 'info') => {
    if (isMobile) {
      onShowGlobalMessage(text, type);
    } else {
      if (localMessageTimerRef.current) clearTimeout(localMessageTimerRef.current);
      setLocalMessage({ text, type });
      localMessageTimerRef.current = setTimeout(() => setLocalMessage(null), 3500);
    }
  };

  const LIMITS = {
    '1': { substrate: 5, enzyme: 2 },
    '2': { substrate: 4, enzyme: 3 },
    '3': { substrate: 3, enzyme: 1 },
  };

  useEffect(() => {
    const baseEas = { '1': 120, '2': 160, '3': 200 };
    let initial: Substrate[] = [];

    (['1', '2', '3'] as EnzymeType[]).forEach(type => {
      for (let i = 0; i < LIMITS[type].substrate; i++) {
        initial.push({
          id: `s-${type}-${i}`,
          type,
          status: 'reactant' as const,
          x: 15 + Math.random() * 70,
          y: 15 + Math.random() * 50,
          vx: (Math.random() - 0.5) * 0.1,
          vy: (Math.random() - 0.5) * 0.11,
          boundEnzyme: null,
          image: `${BASE_PATH}/substrate${type}.svg`,
          products: [`${BASE_PATH}/product${type}_A.svg`, `${BASE_PATH}/product${type}_B.svg`],
          baseEa: baseEas[type]
        });
      }
    });
    setParticles(initial);
  }, []);

  // ─────────────────────────────────────────────────────────
  // ✅ scale 역보정 좌표 변환
  //
  // 부모가 transform:scale(s)를 적용하면:
  //   - 브라우저가 보고하는 rect.width = 실제 논리 width × s
  //   - info.point는 항상 viewport 절대좌표
  //
  // 따라서 논리 퍼센트 좌표로 환산할 때:
  //   dropX = (point.x - rect.left) / (rect.width / scale) × 100
  //
  // 모바일(scale=1)에서는 보정 없이 그대로 동작.
  // ─────────────────────────────────────────────────────────
  const checkBinding = (enzyme: any, point: { x: number; y: number }) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return false;

    const dropX = ((point.x - rect.left) / rect.width) * 100;
    const dropY = ((point.y - rect.top) / rect.height) * 100;

    const BINDING_RADIUS = 15;

    const nearestTarget = particles.find(p => {
      if (p.status !== 'reactant' || p.boundEnzyme) return false;
      const distance = Math.sqrt(
        Math.pow(p.x - dropX, 2) + Math.pow(p.y - dropY, 2)
      );
      return distance < BINDING_RADIUS;
    });

    if (nearestTarget) {
      if (enzyme.type === nearestTarget.type) {
        setParticles(prev => prev.map(p =>
          p.id === nearestTarget.id ? { ...p, boundEnzyme: enzyme } : p
        ));
        setActiveSubstrate({ ...nearestTarget, boundEnzyme: enzyme });
        setFocusedSubstrateId(nearestTarget.id);
        setDraggedEnzymeId(null);
        return true;
      } else {
        showLocalMessage("❌ 기질 특이성 불일치: 이 효소는 해당 반응물과 결합할 수 없습니다.", "warn");
        return false;
      }
    }
    return false;
  };

  const resetFocusTimer = useCallback(() => {
    if (focusTimeoutRef.current) clearTimeout(focusTimeoutRef.current);
    if (!isReacted) {
      focusTimeoutRef.current = setTimeout(() => {
        setFocusedSubstrateId(null);
        setActiveSubstrate(null);
      }, 3000);
    }
  }, [isReacted, setFocusedSubstrateId, setActiveSubstrate]);

  // 열운동 애니메이션 루프
  useEffect(() => {
    const move = () => {
      setParticles(prev => prev.map(p => {
        if (p.id === focusedSubstrateId || p.boundEnzyme) return p;
        let nx = p.x + p.vx, ny = p.y + p.vy;
        let nvx = (nx < 5 || nx > 92) ? p.vx * -1 : p.vx;
        let nvy = (ny < 5 || ny > 80) ? p.vy * -1 : p.vy;
        return { ...p, x: nx, y: ny, vx: nvx, vy: nvy };
      }));

      setFloatingEnzymes(prev => prev.map(fe => {
        if (fe.instanceId === draggedEnzymeId) return fe;
        let nx = fe.x + fe.vx, ny = fe.y + fe.vy;
        let nvx = (nx < 5 || nx > 92) ? fe.vx * -1 : fe.vx;
        let nvy = (ny < 5 || ny > 80) ? fe.vy * -1 : fe.vy;
        return { ...fe, x: nx, y: ny, vx: nvx, vy: nvy };
      }));

      animationRef.current = requestAnimationFrame(move);
    };
    animationRef.current = requestAnimationFrame(move);
    return () => { if (animationRef.current !== null) cancelAnimationFrame(animationRef.current); };
  }, [focusedSubstrateId, draggedEnzymeId]);

  // 반응 완료: 생성물 생성 (+ 효소가 있다면 방출)
  useEffect(() => {
    // 💡 수정됨: activeSubstrate.boundEnzyme 조건 제거 (효소 없이도 실행되도록)
    if (isReacted && activeSubstrate) {
      
      // 1. 반응물을 생성물로 분해
      setParticles(prev => {
        const others = prev.filter(p => p.id !== activeSubstrate.id);
        const newProducts = activeSubstrate.products.map((img, i) => ({
          id: `p-${Date.now()}-${i}`,
          type: activeSubstrate.type,
          status: 'product' as const,
          image: img,
          x: activeSubstrate.x,
          y: activeSubstrate.y,
          vx: i === 0 ? -0.1 : 0.1,
          vy: (Math.random() - 0.5) * 0.1,
          boundEnzyme: null,
          products: [],
          baseEa: 0
        }));
        return [...others, ...newProducts];
      });

      // 2. 만약 효소가 결합되어 있었다면 효소를 분리해서 다시 방출
      if (activeSubstrate.boundEnzyme) {
        const enzyme = activeSubstrate.boundEnzyme;
        setFloatingEnzymes(prev => [...prev, {
          ...enzyme,
          instanceId: `fe-${Date.now()}`,
          x: activeSubstrate.x,
          y: activeSubstrate.y,
          vx: (Math.random() - 0.5) * 0.1,
          vy: (Math.random() - 0.5) * 0.1
        }]);
      }

      // 3. 포커스 해제
      setTimeout(() => {
        setFocusedSubstrateId(null);
        setActiveSubstrate(null);
      }, 500);
    }
  }, [isReacted]);

  const particleSize = isMobile ? 45 : 80;

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[200px] bg-slate-50 overflow-hidden select-none">
      <div className="absolute top-4 left-6 text-[10px] font-black text-slate-300 uppercase tracking-widest">반응 시도 및 관찰 구역</div>

      {/* 로컬 메시지 */}
      <AnimatePresence>
        {localMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-10 left-1/2 -translate-x-1/2 z-[60] pointer-events-none"
          >
            <div className={`px-5 py-2.5 rounded-xl shadow-2xl border text-sm font-bold whitespace-nowrap ${
              localMessage.type === 'warn'
                ? 'bg-red-50 border-red-200 text-red-600'
                : 'bg-blue-50 border-blue-200 text-blue-600'
            }`}>
              {localMessage.text}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 반응물 / 생성물 */}
      {particles.map((p) => (
        <motion.div
          key={p.id}
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${particleSize}px`, height: `${particleSize}px` }}
          animate={{ x: "-50%", y: "-50%" }}
          className={`absolute flex items-center justify-center cursor-pointer ${focusedSubstrateId === p.id ? 'z-20' : 'z-10'}`}
          onClick={() => {
            if (p.status === 'reactant') {
              setFocusedSubstrateId(p.id);
              setActiveSubstrate(p);
              onSubstrateClick();
              resetFocusTimer();
            }
          }}
        >
          {focusedSubstrateId === p.id && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute -inset-2 border-2 border-blue-400 rounded-xl opacity-30" 
            />
          )}
          <div className="relative w-full h-full">
            {p.image && <Image src={p.image} alt="S" fill className="object-contain" draggable={false} unoptimized/>}
            {p.boundEnzyme && p.boundEnzyme.image && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0">
                <Image src={`${BASE_PATH}/${p.boundEnzyme.image}`} alt="E" fill className="object-contain" draggable={false} unoptimized/>
              </motion.div>
            )}
          </div>
        </motion.div>
      ))}

      {/* 유영하는 효소 (반응 후 방출) */}
      {floatingEnzymes.map((fe) => (
        <motion.div
          key={fe.instanceId}
          drag
          dragElastic={0}
          dragMomentum={false}
          style={{ left: `${fe.x}%`, top: `${fe.y}%`, width: `${particleSize}px`, height: `${particleSize}px`, touchAction: 'none' }}
          // ✅ translate(-50%,-50%)를 유지하면서 drag offset 적용
          transformTemplate={(props: any) => {
            const pxX = parseFloat(props.x) || 0;
            const pxY = parseFloat(props.y) || 0;
            return `translate(-50%, -50%) translate(${pxX / scale}px, ${pxY / scale}px)`;
          }}
          className="absolute z-30 cursor-grab active:cursor-grabbing touch-none"
          onDragStart={() => setDraggedEnzymeId(fe.instanceId)}
          onDragEnd={(_, info) => {
            const bound = checkBinding(fe, info.point);
            if (bound) {
              setFloatingEnzymes(prev => prev.filter(e => e.instanceId !== fe.instanceId));
            }
            setDraggedEnzymeId(null);
          }}
        >
          <div className="relative w-full h-full">
            {fe.image ? (
              <Image src={`${BASE_PATH}/${fe.image}`} alt="FE" fill className="object-contain filter drop-shadow-md" draggable={false} unoptimized/>
            ) : (
              <div className="w-full h-full bg-slate-300 rounded-full opacity-50" />
            )}
          </div>
        </motion.div>
      ))}

      {/* 하단 효소 인벤토리 */}
      <div className="absolute bottom-0 w-full bg-white/40 backdrop-blur-md border-t border-slate-200 flex justify-center gap-8 items-center z-40"
        style={{ height: isMobile ? '3.7rem' : '5.5rem' }}
      >
        {[
          { type: '1', name: '카탈레이스', image: 'enzyme1.svg' },
          { type: '2', name: '아밀레이스', image: 'enzyme2.svg' },
          { type: '3', name: '펩신', image: 'enzyme3.svg' }
        ].map((e) => {
          const currentCount =
            particles.filter(p => p.boundEnzyme?.type === e.type).length +
            floatingEnzymes.filter(fe => fe.type === e.type).length;
          const limit = LIMITS[e.type as EnzymeType].enzyme;

          return (
            <div key={e.type} className="group relative flex flex-col items-center">
              <span className={`text-[10px] font-black mb-1 ${currentCount >= limit ? 'text-red-500' : 'text-slate-400'}`}>
                {currentCount} / {limit}
              </span>

              <motion.div
                drag
                dragElastic={0}
                dragMomentum={false}
                dragSnapToOrigin
                style={{ touchAction: 'none' }}
                transformTemplate={(props: any) => {
                  const pxX = parseFloat(props.x) || 0;
                  const pxY = parseFloat(props.y) || 0;
                  return `translate(${pxX / scale}px, ${pxY / scale}px)`;
                }}
                className={`relative cursor-grab active:cursor-grabbing touch-none ${isMobile ? 'w-8 h-8' : 'w-14 h-14'}`}
                onDragStart={() => setDraggedEnzymeId('inventory')}
                onDragEnd={(_, info) => {
                  if (currentCount >= limit) {
                    showLocalMessage(`⚠️ 해당 효소는 더 이상 추가할 수 없습니다. 효소는 재사용 가능합니다.`, "warn");
                    setDraggedEnzymeId(null);
                    return;
                  }
                  checkBinding(e as any, info.point);
                  setDraggedEnzymeId(null);
                }}
              >
                <div className={`absolute inset-0 scale-[1.3] ${isMobile ? '-top-2' : '-top-5'}`}>
                  <Image
                    src={`${BASE_PATH}/${e.image}`}
                    alt={e.name}
                    fill
                    className="object-contain group-hover:scale-110 transition-transform"
                    draggable={false}
                    unoptimized
                  />
                </div>
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default LabTable;
