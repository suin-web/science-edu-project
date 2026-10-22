'use client';

import { useEffect, useRef } from 'react';
import type { AnalysisRow, MotionType } from './motionUtils';

interface Props {
  rawRows: AnalysisRow[];
  correctedRows: AnalysisRow[];
  modelRows: AnalysisRow[];
  motion: MotionType;
  graph: 'position' | 'velocity' | 'acceleration';
  unit: string;
  showRaw: boolean;
  showCorrected: boolean;
  showModel: boolean;
}

export default function GraphCanvas({ rawRows, correctedRows, modelRows, motion, graph, unit, showRaw, showCorrected, showModel }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const W = canvas.width, H = canvas.height;
    const L = 70, R = 22, T = 28, B = 58;
    const w = W - L - R, h = H - T - B;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    const components: Array<'x'|'y'|'s'> = motion === 'INCLINED_PLANE' ? ['s'] : motion === 'FREE_FALL' ? ['y'] : ['x','y'];
    const field = (key: 'x'|'y'|'s'): 'x' | 'y' | 's' | 'vx' | 'vy' | 'vs' | 'a' => {
      if (graph === 'acceleration') return 'a';
      if (key === 's') return graph === 'position' ? 's' : 'vs';
      return graph === 'position' ? key : key === 'x' ? 'vx' : 'vy';
    };
    const datasets = [
      ...(showRaw ? [{ name: '원본', rows: rawRows, style: 'points' as const }] : []),
      ...(showCorrected ? [{ name: '보정', rows: correctedRows, style: 'line' as const }] : []),
      ...(showModel && graph === 'position' ? [{ name: '모델 적합', rows: modelRows, style: 'dashed' as const }] : []),
    ];
    const all = datasets.flatMap(d => components.flatMap(axis =>
      d.rows.map(row => row[field(axis)]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v))));
    if (!all.length) { ctx.fillStyle = '#6b7280'; ctx.font = '16px sans-serif'; ctx.fillText('표시할 측정 데이터가 없어요.', 26, 48); return; }
    const lo = Math.min(0, ...all), hi = Math.max(0, ...all);
    const pad = Math.max(1e-4, (hi - lo) * 0.12);
    const yMin = lo - pad, yMax = hi + pad;
    const allTimes = rawRows.map(r => r.time);
    const tMin = allTimes[0] ?? 0, tMax = Math.max(tMin + 0.001, allTimes[allTimes.length - 1] ?? 1);
    const X = (t: number) => L + (t - tMin) / (tMax - tMin) * w;
    const Y = (v: number) => T + (yMax - v) / (yMax - yMin) * h;
    ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const gx = L + i / 4 * w, gy = T + i / 4 * h;
      ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 1; ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(gx, T); ctx.lineTo(gx, T + h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(L, gy); ctx.lineTo(L + w, gy); ctx.stroke();
      ctx.fillStyle = '#4b5563'; ctx.textAlign = 'center'; ctx.fillText((tMin + i / 4 * (tMax - tMin)).toFixed(2), gx, H - 34);
      ctx.textAlign = 'right'; ctx.fillText((yMax - i / 4 * (yMax - yMin)).toFixed(2), L - 9, gy + 4);
    }
    ctx.setLineDash([]); ctx.strokeStyle = '#6b7280'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, T + h); ctx.lineTo(L + w, T + h); ctx.stroke();
    for (const dataset of datasets) {
      components.forEach(axis => {
        const color = axis === 'x' ? '#2563eb' : axis === 's' ? '#7c3aed' : '#ea580c';
        ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = dataset.style === 'line' ? 2.8 : 1.8;
        ctx.setLineDash(dataset.style === 'dashed' ? [7, 5] : []);
        let opened = false;
        ctx.beginPath();
        for (const row of dataset.rows) {
          const v = row[field(axis)];
          if (v == null || !Number.isFinite(v)) { opened = false; continue; }
          if (dataset.style === 'points') {
            ctx.moveTo(X(row.time) + 3.2, Y(v)); ctx.arc(X(row.time), Y(v), 3.2, 0, Math.PI * 2);
          } else if (!opened) {
            ctx.moveTo(X(row.time), Y(v)); opened = true;
          } else ctx.lineTo(X(row.time), Y(v));
        }
        if (dataset.style === 'points') ctx.fill(); else ctx.stroke();
        ctx.setLineDash([]);
      });
    }
    ctx.fillStyle = '#374151'; ctx.textAlign = 'left'; ctx.font = '13px sans-serif';
    ctx.fillText(`${graph === 'position' ? '출발점 기준 변위' : graph === 'velocity' ? '구간 평균 속도' : '구간 평균 가속도'} (${unit})`, L, 16);
    ctx.textAlign = 'right'; ctx.fillText('시간 (s)', W - R, H - 8);
  }, [rawRows, correctedRows, modelRows, motion, graph, unit, showRaw, showCorrected, showModel]);
  return <div className="space-y-2">
    <canvas ref={ref} width={730} height={325} className="w-full h-auto bg-white border rounded-lg border-gray-200" role="img" aria-label={`시간에 따른 ${graph === 'position' ? '변위' : graph === 'velocity' ? '구간 평균 속도' : '구간 평균 가속도'} 그래프`} />
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
      {motion === 'HORIZONTAL_PROJECTILE' ? <><span><span className="text-blue-600 font-bold">●</span> 수평 방향</span><span><span className="text-orange-600 font-bold">●</span> 연직 방향</span></> : <span>{motion === 'INCLINED_PLANE' ? '경사면을 따른 이동' : '아래쪽 이동'}</span>}
      {showRaw && <span>● 원본 측정점</span>}
      {showCorrected && <span>― 보정한 자료</span>}
      {showModel && graph === 'position' && <span>┄ 측정값에 맞춘 모델</span>}
    </div>
  </div>;
}
