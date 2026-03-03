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
}

const LabTable = ({ focusedSubstrateId, setFocusedSubstrateId, onSubstrateClick, activeSubstrate, setActiveSubstrate, isReacted }: LabTableProps) => {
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
      }, 2000);
    }
  }, [isReacted, setFocusedSubstrateId, setActiveSubstrate]);

  // 초기 12개 반응물 생성
  useEffect(() => {
    const types: ('square' | 'star' | 'triangle')[] = ['square', 'star', 'triangle'];
    const initial = Array.from({ length: 12 }).map((_, i) => {
      const type = types[i % 3];
      const prodImages = type === 'star' ? ['piece1', 'piece2', 'piece3'] : ['piece1', 'piece2'];
      return {
        id: `s-${i}`, type, status: 'reactant' as const,
        x: 10 + Math.random() * 80, y: 10 + Math.random() * 50,
        vx: (Math.random() - 0.5) * 0.12, vy: (Math.random() - 0.5) * 0.12,
        boundEnzyme: null, image: `/images/programs/enzyme-simulation/substrate-${type}.png`,
        products: prodImages.map(p => `/images/programs/enzyme-simulation/product-${type}-${p}.png`)
      };
    });
    setParticles(initial);
  }, []);

  // 유영 애니메이션 루프
  useEffect(() => {
    const move = () => {
      setParticles(prev => prev.map(p => {
        if (p.id === focusedSubstrateId || p.boundEnzyme) return p;
        let nx = p.x + p.vx, ny = p.y + p.vy;
        let nvx = (nx < 5 || nx > 92) ? p.vx * -1 : p.vx;
        let nvy = (ny < 5 || ny > 75) ? p.vy * -1 : p.vy;
        return { ...p, x: nx, y: ny, vx: nvx, vy: nvy };
      }));
      setFloatingEnzymes(prev => prev.map(e => {
        let nx = e.x + e.vx, ny = e.y + e.vy;
        let nvx = (nx < 5 || nx > 92) ? e.vx * -1 : e.vx;
        let nvy = (ny < 5 || ny > 75) ? e.vy * -1 : e.vy;
        return { ...e, x: nx, y: ny, vx: nvx, vy: nvy };
      }));
      animationRef.current = requestAnimationFrame(move);
    };
    animationRef.current = requestAnimationFrame(move);
    return () => { if (animationRef.current !== null) cancelAnimationFrame(animationRef.current); };
  }, [focusedSubstrateId]);

  // 다중 생성물 쪼개기
  useEffect(() => {
    if (isReacted && activeSubstrate) {
      if (focusTimeoutRef.current) clearTimeout(focusTimeoutRef.current);
      const enzyme = activeSubstrate.boundEnzyme;
      setParticles(prev => {
        const others = prev.filter(p => p.id !== activeSubstrate.id);
        const newProducts = activeSubstrate.products.map((img, i) => ({
          id: `p-${Date.now()}-${i}`, type: activeSubstrate.type, status: 'product' as const,
          image: img, x: activeSubstrate.x + (i * 2), y: activeSubstrate.y + (i * 2),
          vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
          boundEnzyme: null, products: []
        }));
        return [...others, ...newProducts];
      });
      if (enzyme) {
        setFloatingEnzymes(prev => [...prev, { ...enzyme, instanceId: `fe-${Date.now()}`, x: activeSubstrate.x, y: activeSubstrate.y, vx: 0.15, vy: 0.15 }]);
      }
    }
  }, [isReacted]);

  const checkBinding = (enzyme: any, point: { x: number, y: number }) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return false;
    const dropX = ((point.x - rect.left) / rect.width) * 100;
    const dropY = ((point.y - rect.top) / rect.height) * 100;
    
    // ✅ 결합 인식 범위(히트박스)를 12에서 15로 넓혀서 결합이 잘 되도록 수정
    const target = particles.find(p => p.status === 'reactant' && !p.boundEnzyme && p.type === enzyme.shape && Math.abs(p.x - dropX) < 15 && Math.abs(p.y - dropY) < 15);
    
    if (target) {
      setParticles(prev => prev.map(p => p.id === target.id ? { ...p, boundEnzyme: enzyme } : p));
      setActiveSubstrate({ ...target, boundEnzyme: enzyme });
      setFocusedSubstrateId(target.id);
      resetFocusTimer();
      return true;
    }
    return false;
  };

  return (
    <div ref={containerRef} className="relative w-full h-full bg-white overflow-hidden select-none">
      <div className="absolute top-4 left-6 text-[10px] font-black text-slate-300 uppercase">Molecular Environment</div>

      {particles.map((p) => (
        <motion.div key={p.id} style={{ left: `${p.x}%`, top: `${p.y}%`, width: 34, height: 34 }}
          className={`absolute flex items-center justify-center cursor-pointer ${focusedSubstrateId === p.id ? 'z-20 ring-2 ring-blue-300 rounded-lg' : 'z-10'}`}
          onClick={() => { if (p.status === 'reactant') { setFocusedSubstrateId(p.id); setActiveSubstrate(p); onSubstrateClick(); resetFocusTimer(); } }}>
          <div className="relative w-full h-full flex items-center justify-center overflow-visible">
            <Image src={p.image} alt="S" fill className="object-contain" draggable={false} />
            {p.boundEnzyme && (
              <div className="absolute flex items-center justify-center" style={{ width: 60, height: 60, transform: 'translateY(1%)' }}>
                 <Image src={p.boundEnzyme.image} alt="E" width={60} height={60} className="object-contain" draggable={false} />
              </div>
            )}
          </div>
        </motion.div>
      ))}

      {floatingEnzymes.map((fe) => (
        <motion.div key={fe.instanceId} drag dragSnapToOrigin style={{ left: `${fe.x}%`, top: `${fe.y}%`, width: 60, height: 60 }}
          className="absolute z-30 cursor-grab active:cursor-grabbing"
          onDragEnd={(_, info) => { if (checkBinding(fe, info.point)) setFloatingEnzymes(prev => prev.filter(e => e.instanceId !== fe.instanceId)); }}>
          <Image src={fe.image} alt="FE" fill className="object-contain" draggable={false} />
        </motion.div>
      ))}

      <div className="absolute bottom-0 w-full h-24 bg-gray-50/80 border-t border-gray-100 flex justify-center gap-10 items-center z-40">
        {[
          { id: 'e-sq', shape: 'square', name: '사각형 효소', image: '/images/programs/enzyme-simulation/enzyme-square.png', reduction: 0.35 },
          { id: 'e-st', shape: 'star', name: '별 효소', image: '/images/programs/enzyme-simulation/enzyme-star.png', reduction: 0.35 },
          { id: 'e-tr', shape: 'triangle', name: '삼각형 효소', image: '/images/programs/enzyme-simulation/enzyme-triangle.png', reduction: 0.35 }
        ].map((e) => (
          <motion.div key={e.id} drag dragSnapToOrigin className="w-16 h-16 relative cursor-grab active:cursor-grabbing flex items-center justify-center"
            onDragEnd={(_, info) => checkBinding(e as any, info.point)}>
            <Image src={e.image} alt={e.name} width={60} height={60} className="object-contain" draggable={false} />
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default LabTable;