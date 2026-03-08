"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Enzyme, Substrate, FloatingEnzyme } from "./types";

interface LabTableProps {
  focusedSubstrateId: string | null;
  setFocusedSubstrateId: (id: string | null) => void;
  onSubstrateClick: () => void;
  activeSubstrate: Substrate | null;
  setActiveSubstrate: (s: Substrate | null) => void;
  isReacted: boolean;
  onSpecificityError: () => void; // ✅ 부모로부터 에러 처리 함수 수신
}

const LabTable = ({ 
  focusedSubstrateId, 
  setFocusedSubstrateId, 
  onSubstrateClick, 
  activeSubstrate, 
  setActiveSubstrate, 
  isReacted,
  onSpecificityError 
}: LabTableProps) => {
  const [particles, setParticles] = useState<Substrate[]>([]);
  const [floatingEnzymes, setFloatingEnzymes] = useState<FloatingEnzyme[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);
  const focusTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const resetFocusTimer = useCallback(() => {
    if (focusTimeoutRef.current) clearTimeout(focusTimeoutRef.current);
    if (!isReacted) {
      focusTimeoutRef.current = setTimeout(() => {
        setFocusedSubstrateId(null);
        setActiveSubstrate(null);
      }, 3000); // 넉넉하게 3초로 조정
    }
  }, [isReacted, setFocusedSubstrateId, setActiveSubstrate]);

  // ✅ 결합 로직 통합 (기질 특이성 검증 포함)
  const checkBinding = (enzyme: any, point: { x: number, y: number }) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return false;
    
    const dropX = ((point.x - rect.left) / rect.width) * 100;
    const dropY = ((point.y - rect.top) / rect.height) * 100;
    
    // 1. 드롭 위치 근처에 있는 '아무' 반응물을 먼저 찾습니다.
    const nearestTarget = particles.find(p => 
      p.status === 'reactant' && 
      !p.boundEnzyme && 
      Math.abs(p.x - dropX) < 15 && 
      Math.abs(p.y - dropY) < 15
    );

    if (nearestTarget) {
      // 2. 기질 특이성 체크 (핵심 로직)
      // 여기서 enzyme.shape와 p.type을 비교합니다.
      const isCompatible = enzyme.shape === nearestTarget.type;

      if (isCompatible) {
        // ✅ 결합 성공
        setParticles(prev => prev.map(p => p.id === nearestTarget.id ? { ...p, boundEnzyme: enzyme } : p));
        setActiveSubstrate({ ...nearestTarget, boundEnzyme: enzyme });
        setFocusedSubstrateId(nearestTarget.id);
        resetFocusTimer();
        return true;
      } else {
        // ❌ 기질 특이성 불일치: 에러 메시지 호출
        onSpecificityError();
        return false;
      }
    }
    return false;
  };

  // 초기 반응물 생성 로직 (기존 유지)
  useEffect(() => {
    const types: ('square' | 'star' | 'triangle')[] = ['square', 'star', 'triangle'];
    const initial = Array.from({ length: 12 }).map((_, i) => {
      const type = types[i % 3];
      const prodImages = type === 'star' ? ['piece1', 'piece2', 'piece3'] : ['piece1', 'piece2'];
      return {
        id: `s-${i}`, type, status: 'reactant' as const,
        x: 10 + Math.random() * 80, y: 10 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 0.15, vy: (Math.random() - 0.5) * 0.15,
        boundEnzyme: null, image: `/images/programs/enzyme-simulation/substrate-${type}.png`,
        products: prodImages.map(p => `/images/programs/enzyme-simulation/product-${type}-${p}.png`)
      };
    });
    setParticles(initial);
  }, []); // 초기화 시 재생성

  // 유영 애니메이션 루프 (기존 유지)
  useEffect(() => {
    const move = () => {
      setParticles(prev => prev.map(p => {
        if (p.id === focusedSubstrateId || p.boundEnzyme) return p;
        let nx = p.x + p.vx, ny = p.y + p.vy;
        let nvx = (nx < 5 || nx > 95) ? p.vx * -1 : p.vx;
        let nvy = (ny < 5 || ny > 85) ? p.vy * -1 : p.vy;
        return { ...p, x: nx, y: ny, vx: nvx, vy: nvy };
      }));
      animationRef.current = requestAnimationFrame(move);
    };
    animationRef.current = requestAnimationFrame(move);
    return () => { if (animationRef.current !== null) cancelAnimationFrame(animationRef.current); };
  }, [focusedSubstrateId]);

  // 반응 완료 시 쪼개기 로직 (기존 유지)
  useEffect(() => {
    if (isReacted && activeSubstrate) {
      if (focusTimeoutRef.current) clearTimeout(focusTimeoutRef.current);
      const enzyme = activeSubstrate.boundEnzyme;
      setParticles(prev => {
        const others = prev.filter(p => p.id !== activeSubstrate.id);
        const newProducts = activeSubstrate.products.map((img, i) => ({
          id: `p-${Date.now()}-${i}`, type: activeSubstrate.type, status: 'product' as const,
          image: img, x: activeSubstrate.x + (i * 4), y: activeSubstrate.y + (i * 4),
          vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5,
          boundEnzyme: null, products: []
        }));
        return [...others, ...newProducts];
      });
      // 효소는 다시 자유 상태가 됨
      if (enzyme) {
        setFloatingEnzymes(prev => [...prev, { ...enzyme, instanceId: `fe-${Date.now()}`, x: activeSubstrate.x, y: activeSubstrate.y, vx: 0.2, vy: 0.2 }]);
      }
    }
  }, [isReacted]);

  return (
    <div ref={containerRef} className="relative w-full h-full bg-slate-50 overflow-hidden select-none">
      <div className="absolute top-4 left-6 text-[10px] font-black text-slate-300 uppercase tracking-widest">Molecular Environment</div>

      {/* 반응물 및 생성물 렌더링 */}
      {particles.map((p) => (
        <motion.div 
          key={p.id} 
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: 40, height: 40 }}
          initial={false}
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
          {/* 포커스 링 효과 */}
          {focusedSubstrateId === p.id && (
            <motion.div layoutId="focusRing" className="absolute -inset-2 border-2 border-blue-400 rounded-xl opacity-50" />
          )}
          
          <div className="relative w-full h-full flex items-center justify-center">
            <Image src={p.image} alt="S" fill className="object-contain drop-shadow-sm" draggable={false} />
            {p.boundEnzyme && (
              <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                className="absolute flex items-center justify-center" style={{ width: 70, height: 70 }}>
                 <Image src={p.boundEnzyme.image} alt="E" fill className="object-contain" draggable={false} />
              </motion.div>
            )}
          </div>
        </motion.div>
      ))}

      {/* 유영하는 효소 (반응 후 방출된 효소들) */}
      {floatingEnzymes.map((fe) => (
        <motion.div key={fe.instanceId} drag dragSnapToOrigin style={{ left: `${fe.x}%`, top: `${fe.y}%`, width: 65, height: 65 }}
          className="absolute z-30 cursor-grab active:cursor-grabbing"
          onDragEnd={(_, info) => { 
            if (checkBinding(fe, info.point)) {
              setFloatingEnzymes(prev => prev.filter(e => e.instanceId !== fe.instanceId));
            } 
          }}>
          <Image src={fe.image} alt="FE" fill className="object-contain filter drop-shadow-md" draggable={false} />
        </motion.div>
      ))}

      {/* 하단 효소 저장소 (인벤토리) */}
      <div className="absolute bottom-0 w-full h-24 bg-white/60 backdrop-blur-md border-t border-slate-200 flex justify-center gap-12 items-center z-40">
        {[
          { id: 'e-sq', shape: 'square', name: '아밀레이스', image: '/images/programs/enzyme-simulation/enzyme-square.png' },
          { id: 'e-st', shape: 'star', name: '카탈레이스', image: '/images/programs/enzyme-simulation/enzyme-star.png' },
          { id: 'e-tr', shape: 'triangle', name: '펩신', image: '/images/programs/enzyme-simulation/enzyme-triangle.png' }
        ].map((e) => (
          <div key={e.id} className="group relative flex flex-col items-center">
            <motion.div drag dragSnapToOrigin className="w-16 h-16 relative cursor-grab active:cursor-grabbing flex items-center justify-center z-50"
              onDragEnd={(_, info) => checkBinding(e as any, info.point)}>
              <Image src={e.image} alt={e.name} fill className="object-contain group-hover:scale-110 transition-transform" draggable={false} />
            </motion.div>
            <span className="absolute -bottom-2 text-[9px] font-bold text-slate-400 group-hover:text-blue-500 transition-colors uppercase tracking-tighter">{e.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LabTable;