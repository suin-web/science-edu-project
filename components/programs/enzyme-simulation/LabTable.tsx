// 💡 LabTable.tsx 전체 교체
"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import Image from "next/image";
import { Enzyme, Substrate, FloatingEnzyme, EnzymeType } from "./types";

interface LabTableProps {
  scale: number;
  isMobile: boolean; // ✅ 모바일 여부를 받아 크기를 조절합니다.
  focusedSubstrateId: string | null;
  setFocusedSubstrateId: (id: string | null) => void;
  onSubstrateClick: () => void;
  activeSubstrate: Substrate | null;
  setActiveSubstrate: (s: Substrate | null) => void;
  isReacted: boolean;
}

const LabTable = ({ scale, isMobile, focusedSubstrateId, setFocusedSubstrateId, onSubstrateClick, activeSubstrate, setActiveSubstrate, isReacted }: LabTableProps) => {
  const [particles, setParticles] = useState<Substrate[]>([]);
  const [floatingEnzymes, setFloatingEnzymes] = useState<FloatingEnzyme[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);
  const focusTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [draggedEnzymeId, setDraggedEnzymeId] = useState<string | null>(null);
  const BASE_PATH = "/images/programs/enzyme-simulation";

  const [localMessage, setLocalMessage] = useState<{ text: string; type: 'warn' | 'info' } | null>(null);
  const localMessageTimerRef = useRef<NodeJS.Timeout | null>(null);

  // ✅ 핵심: 모바일일 때는 입자 크기를 45px로 줄여 공간 확보
  const particleSize = isMobile ? 45 : 80;

  const showLocalMessage = (text: string, type: 'warn' | 'info') => {
    if (localMessageTimerRef.current) clearTimeout(localMessageTimerRef.current);
    setLocalMessage({ text, type });
    localMessageTimerRef.current = setTimeout(() => setLocalMessage(null), 3500);
  };

  const LIMITS = { '1': { substrate: 5, enzyme: 2 }, '2': { substrate: 4, enzyme: 3 }, '3': { substrate: 3, enzyme: 1 } };

  useEffect(() => {
    const baseEas = { '1': 120, '2': 160, '3': 200 };
    let initial: Substrate[] = [];
    (['1', '2', '3'] as EnzymeType[]).forEach(type => {
      for (let i = 0; i < LIMITS[type].substrate; i++) {
        initial.push({
          id: `s-${type}-${i}`, type, status: 'reactant' as const,
          x: 15 + Math.random() * 70, y: 15 + Math.random() * 50,
          vx: (Math.random() - 0.5) * 0.1, vy: (Math.random() - 0.5) * 0.11,
          boundEnzyme: null, image: `${BASE_PATH}/substrate${type}.svg`, products: [`${BASE_PATH}/product${type}_A.svg`, `${BASE_PATH}/product${type}_B.svg`], baseEa: baseEas[type]
        });
      }
    });
    setParticles(initial);
  }, []);

  const checkBinding = (enzyme: any, point: { x: number, y: number }) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return false;
    const realX = point.x * scale; const realY = point.y * scale;
    const logicalWidth = rect.width / scale; const logicalHeight = rect.height / scale;
    const dropX = ((realX - rect.left) / logicalWidth) * 100;
    const dropY = ((realY - rect.top) / logicalHeight) * 100;
    const BINDING_RADIUS = 15;
    const nearestTarget = particles.find(p => {
      if (p.status !== 'reactant' || p.boundEnzyme) return false;
      const distance = Math.sqrt(Math.pow(p.x - dropX, 2) + Math.pow(p.y - dropY, 2));
      return distance < BINDING_RADIUS;
    });

    if (nearestTarget) {
      if (enzyme.type === nearestTarget.type) {
        setParticles(prev => prev.map(p => p.id === nearestTarget.id ? { ...p, boundEnzyme: enzyme } : p));
        setActiveSubstrate({ ...nearestTarget, boundEnzyme: enzyme });
        setFocusedSubstrateId(nearestTarget.id); setDraggedEnzymeId(null);
        return true;
      } else { showLocalMessage("❌ 기질 특이성 불일치", "warn"); return false; }
    }
    return false;
  };

  const resetFocusTimer = useCallback(() => {
    if (focusTimeoutRef.current) clearTimeout(focusTimeoutRef.current);
    if (!isReacted) focusTimeoutRef.current = setTimeout(() => { setFocusedSubstrateId(null); setActiveSubstrate(null); }, 3000);
  }, [isReacted, setFocusedSubstrateId, setActiveSubstrate]);

  useEffect(() => {
    if (draggedEnzymeId !== null) return;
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

  useEffect(() => {
    if (isReacted && activeSubstrate && activeSubstrate.boundEnzyme) {
      const enzyme = activeSubstrate.boundEnzyme;
      setParticles(prev => {
        const others = prev.filter(p => p.id !== activeSubstrate.id);
        const newProducts = activeSubstrate.products.map((img, i) => ({
          id: `p-${Date.now()}-${i}`, type: activeSubstrate.type, status: 'product' as const, image: img,
          x: activeSubstrate.x, y: activeSubstrate.y, vx: i === 0 ? -0.1 : 0.1, vy: (Math.random() - 0.5) * 0.1, boundEnzyme: null, products: [], baseEa: 0
        }));
        return [...others, ...newProducts];
      });
      setFloatingEnzymes(prev => [...prev, { ...enzyme, instanceId: `fe-${Date.now()}`, x: activeSubstrate.x, y: activeSubstrate.y, vx: (Math.random() - 0.5) * 0.1, vy: (Math.random() - 0.5) * 0.1 }]);
      setTimeout(() => { setFocusedSubstrateId(null); setActiveSubstrate(null); }, 500);
    }
  }, [isReacted]);

  return (
    <MotionConfig transformPagePoint={(p) => ({ x: p.x / scale, y: p.y / scale })}>
      {/* 🔥 핵심: min-h-[600px] 제거 완료! 이제 부모 크기에 유연하게 맞춰집니다. */}
      <div ref={containerRef} className="relative w-full h-full bg-slate-50 overflow-hidden select-none">
        
        <div className={`absolute ${isMobile ? 'top-2 left-3 text-[8px]' : 'top-4 left-6 text-[10px]'} font-black text-slate-300 uppercase tracking-widest`}>반응 시도 및 관찰 구역</div>
        
        <AnimatePresence>
          {localMessage && (
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="absolute top-10 left-1/2 -translate-x-1/2 z-[60] pointer-events-none">
              <div className={`px-4 py-2 rounded-xl shadow-lg border text-xs font-bold whitespace-nowrap ${localMessage.type === 'warn' ? 'bg-red-50 border-red-200 text-red-600' : 'bg-blue-50 border-blue-200 text-blue-600'}`}>{localMessage.text}</div>
            </motion.div>
          )}
        </AnimatePresence>

        {particles.map((p) => (
          <motion.div key={p.id} style={{ left: `${p.x}%`, top: `${p.y}%`, width: particleSize, height: particleSize }} animate={{ x: "-50%", y: "-50%" }} className={`absolute flex items-center justify-center cursor-pointer ${focusedSubstrateId === p.id ? 'z-20' : 'z-10'}`}
            onClick={() => { if (p.status === 'reactant') { setFocusedSubstrateId(p.id); setActiveSubstrate(p); onSubstrateClick(); resetFocusTimer(); } }}
          >
            {focusedSubstrateId === p.id && <motion.div layoutId="focusRing" className="absolute -inset-2 border-2 border-blue-400 rounded-xl opacity-30" />}
            <div className="relative w-full h-full">
              <Image src={p.image} alt="S" fill className="object-contain pointer-events-none" draggable={false} />
              {p.boundEnzyme && p.boundEnzyme.image && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0">
                   <Image src={`${BASE_PATH}/${p.boundEnzyme.image}`} alt="E" fill className="object-contain pointer-events-none" draggable={false} />
                </motion.div>
              )}
            </div>
          </motion.div>
        ))}

        {floatingEnzymes.map((fe) => (
          <motion.div key={fe.instanceId} drag dragElastic={0} dragMomentum={false} transformTemplate={(_, generatedTransform) => `translate(-50%, -50%) ${generatedTransform}`}
            style={{ left: `${fe.x}%`, top: `${fe.y}%`, width: particleSize, height: particleSize }}
            className="absolute z-30 cursor-grab active:cursor-grabbing touch-none"
            onDragStart={() => setDraggedEnzymeId(fe.instanceId)}
            onDragEnd={(_, info) => {
              const bound = checkBinding(fe, info.point);
              if (bound) setFloatingEnzymes(prev => prev.filter(e => e.instanceId !== fe.instanceId));
              setDraggedEnzymeId(null);
            }}
          >
            <div className="absolute -inset-10 bg-transparent z-0" />
            <div className="relative w-full h-full z-10 pointer-events-none">
              {fe.image ? ( <Image src={`${BASE_PATH}/${fe.image}`} alt="FE" fill className="object-contain filter drop-shadow-md pointer-events-none" draggable={false} /> ) : ( <div className="w-full h-full bg-slate-300 rounded-full opacity-50" /> )}
            </div>
          </motion.div>
        ))}

        {/* ✅ 인벤토리 높이를 모바일 환경에 맞춰 확 줄였습니다. (h-14) */}
        <div className={`absolute bottom-0 w-full bg-white/60 backdrop-blur-md border-t border-slate-200 flex justify-center items-center z-40 ${isMobile ? 'h-14 gap-6' : 'h-24 gap-16'}`}>
          {[ { type: '1', name: '카탈레이스', image: 'enzyme1.svg' }, { type: '2', name: '아밀레이스', image: 'enzyme2.svg' }, { type: '3', name: '펩신', image: 'enzyme3.svg' } ].map((e) => {
            const currentCount = particles.filter(p => p.boundEnzyme?.type === e.type).length + floatingEnzymes.filter(fe => fe.type === e.type).length;
            const limit = LIMITS[e.type as EnzymeType].enzyme;

            return (
              <div key={e.type} className="group relative flex flex-col items-center">
                <span className={`font-black mb-0.5 ${isMobile ? 'text-[8px]' : 'text-[10px] mb-1'} ${currentCount >= limit ? 'text-red-500' : 'text-slate-400'}`}>{currentCount} / {limit}</span>

                {/* ✅ 효소 아이콘 크기도 모바일에 맞게 작게 렌더링 (w-8 h-8) */}
                <motion.div drag dragElastic={0} dragMomentum={false} className={`relative cursor-grab active:cursor-grabbing touch-none ${isMobile ? 'w-8 h-8' : 'w-16 h-16'}`} dragSnapToOrigin
                  onDragStart={() => setDraggedEnzymeId('inventory')}
                  onDragEnd={(_, info) => {
                    if (currentCount >= limit) { showLocalMessage(`⚠️ 더 이상 추가할 수 없습니다.`, "warn"); setDraggedEnzymeId(null); return; }
                    checkBinding(e as any, info.point); setDraggedEnzymeId(null);
                  }}
                >
                  <div className="absolute -inset-10 bg-transparent z-0" />
                  <div className={`absolute inset-0 z-10 pointer-events-none ${isMobile ? 'scale-[1.6] -top-2' : 'scale-[1.3] -top-6'}`}> 
                    <Image src={`${BASE_PATH}/${e.image}`} alt={e.name} fill className="object-contain group-hover:scale-110 transition-transform pointer-events-none" draggable={false} />
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionConfig>
  );
};

export default LabTable;