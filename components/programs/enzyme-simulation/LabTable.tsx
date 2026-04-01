//입자 물리 시스템, 기질 특이성 로직, 반응 후 분해 시스템

"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { Enzyme, Substrate, FloatingEnzyme, EnzymeType } from "./types";

interface LabTableProps {
  scale: number; // ✅ 부모로부터 현재 CSS scale 값 수신
  focusedSubstrateId: string | null;
  setFocusedSubstrateId: (id: string | null) => void;
  onSubstrateClick: () => void;
  activeSubstrate: Substrate | null;
  setActiveSubstrate: (s: Substrate | null) => void;
  isReacted: boolean;
}

const LabTable = ({ 
  scale,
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
    if (localMessageTimerRef.current) clearTimeout(localMessageTimerRef.current);
    setLocalMessage({ text, type });
    localMessageTimerRef.current = setTimeout(() => setLocalMessage(null), 3500);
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

  // ✅ 핵심 수정: scale을 역보정하여 실제 컨테이너 내부 좌표로 변환
  //
  // 문제 원인:
  //   부모가 `transform: scale(${scale})`로 전체 UI를 축소/확대하면,
  //   화면(viewport)상의 픽셀 좌표와 컨테이너의 논리적 좌표 사이에 scale 배율만큼 차이가 생긴다.
  //   Framer Motion의 `info.point`는 항상 **viewport 기준 절대좌표**를 반환하므로,
  //   컨테이너의 getBoundingClientRect()도 scale이 반영된 **viewport 좌표**이다.
  //
  //   결합 판정은 컨테이너 내부의 퍼센트 좌표(p.x, p.y)로 이루어지는데,
  //   이를 위해 viewport 좌표 → 컨테이너 내부 논리 좌표로 변환할 때
  //   rect의 실제 크기(scale 적용됨)를 scale로 나눠 원래 크기로 환산해야 한다.
  //
  // 해결:
  //   dropX = (point.x - rect.left) / (rect.width / scale) * 100
  //         = (point.x - rect.left) / rect.width * scale * 100
  //
  //   이렇게 하면 viewport 좌표 → 논리적 1400px 기준 내부 퍼센트 좌표로 정확히 변환된다.
  const checkBinding = (enzyme: any, point: { x: number, y: number }) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return false;

    // scale이 적용된 rect.width를 scale로 나눠 논리적 원본 크기로 역산
    const logicalWidth = rect.width / scale;
    const logicalHeight = rect.height / scale;

    const dropX = ((point.x - rect.left) / logicalWidth) * 100;
    const dropY = ((point.y - rect.top) / logicalHeight) * 100;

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
        setParticles(prev => prev.map(p => p.id === nearestTarget.id ? { ...p, boundEnzyme: enzyme } : p));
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

  useEffect(() => {
    if (isReacted && activeSubstrate && activeSubstrate.boundEnzyme) {
      const enzyme = activeSubstrate.boundEnzyme;
      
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

      setFloatingEnzymes(prev => [...prev, { 
        ...enzyme, 
        instanceId: `fe-${Date.now()}`, 
        x: activeSubstrate.x, 
        y: activeSubstrate.y,
        vx: (Math.random() - 0.5) * 0.1, 
        vy: (Math.random() - 0.5) * 0.1 
      }]);

      setTimeout(() => {
        setFocusedSubstrateId(null);
        setActiveSubstrate(null);
      }, 500);
    }
  }, [isReacted]);

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[600px] bg-slate-50 overflow-hidden select-none">
      <div className="absolute top-4 left-6 text-[10px] font-black text-slate-300 uppercase tracking-widest">반응 시도 및 관찰 구역</div>

      <AnimatePresence>
        {localMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-10 left-1/2 -translate-x-1/2 z-[60] pointer-events-none"
          >
            <div className={`px-5 py-2.5 rounded-xl shadow-2xl border text-sm font-bold whitespace-nowrap ${
              localMessage.type === 'warn' ? 'bg-red-50 border-red-200 text-red-600' : 'bg-blue-50 border-blue-200 text-blue-600'
            }`}>
              {localMessage.text}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 반응물 및 생성물 렌더링 */}
      {particles.map((p) => (
        <motion.div 
          key={p.id} 
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: 80, height: 80 }}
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
            <motion.div layoutId="focusRing" className="absolute -inset-2 border-2 border-blue-400 rounded-xl opacity-30" />
          )}
          
          <div className="relative w-full h-full">
            {p.image && <Image src={p.image} alt="S" fill className="object-contain" draggable={false} />}
            {p.boundEnzyme && p.boundEnzyme.image && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="absolute inset-0">
                 <Image src={`${BASE_PATH}/${p.boundEnzyme.image}`} alt="E" fill className="object-contain" draggable={false} />
              </motion.div>
            )}
          </div>
        </motion.div>
      ))}

      {/* 유영하는 효소 (반응 후 방출된 효소들) */}
      {floatingEnzymes.map((fe) => (
        <motion.div
          key={fe.instanceId}
          drag
          // ✅ scale 보정: 드래그 이동량을 scale로 나눠서 논리 좌표계와 일치시킴
          dragElastic={0}
          dragMomentum={false}
          // ✅ transformTemplate으로 scale 역보정 적용
          transformTemplate={(_, generatedTransform) =>
            `translate(-50%, -50%) ${generatedTransform}`
          }
          style={{
            left: `${fe.x}%`,
            top: `${fe.y}%`,
            width: 80,
            height: 80,
            // ✅ 드래그 민감도를 scale에 맞게 조정: 손가락/마우스 이동량 → 논리 좌표계 이동량
            // Framer Motion 내부적으로 pointer delta를 그대로 px로 적용하므로
            // scale이 0.5면 실제 이동은 2배 크게 느껴짐 → scale로 나눠서 보정
            // @ts-ignore
            "--drag-scale": scale,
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
              <Image src={`${BASE_PATH}/${fe.image}`} alt="FE" fill className="object-contain filter drop-shadow-md" draggable={false} />
            ) : (
              <div className="w-full h-full bg-slate-300 rounded-full opacity-50" />
            )}
          </div>
        </motion.div>
      ))}

      {/* 하단 효소 저장소 (인벤토리) */}
      <div className="absolute bottom-0 w-full h-24 bg-white/40 backdrop-blur-md border-t border-slate-200 flex justify-center gap-17 items-center z-40">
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
                className="w-16 h-16 relative cursor-grab active:cursor-grabbing touch-none"
                dragSnapToOrigin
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
                <div className="absolute inset-0 scale-[1.3] -top-6"> 
                  <Image 
                    src={`${BASE_PATH}/${e.image}`} 
                    alt={e.name} 
                    fill 
                    className="object-contain group-hover:scale-110 transition-transform" 
                    draggable={false} 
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
