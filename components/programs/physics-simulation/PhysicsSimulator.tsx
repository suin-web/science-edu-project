'use client';

// ============================================================
// PhysicsSimulator.tsx
//
// 설계 원칙:
//   1. AI(route.ts)는 자연어 파싱(재료 추출)만 담당
//   2. 물리 계산 전부 이 파일의 PHYSICS_ENGINE에서 처리
//      → API 호출 횟수 최소화, 계산 신뢰도 보장
//
// 핵심 물리 모델 (비탄성 충돌):
//   - 충격량 J = m·v = m·√(2gh)  [낙하 후 충돌 직전 속도]
//   - 충격량-운동량 정리: J = F_avg · Δt
//   - 따라서 F_avg = J / Δt  (탄성 충돌의 2배 아님 — 달걀은 비탄성)
//   - 충격량은 높이가 같으면 항상 동일 → 그래프 면적 보존
//   - 달걀 파괴 임계력 ≈ 30 N (문헌: Egg Shell Strength ~25-35 N)
// ============================================================

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  RotateCcw,
  Info,
  Activity,
  ShieldAlert,
  CheckCircle2,
  Zap,
  TrendingDown,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

// ─────────────────────────────────────────────
// 1. 물리 상수 및 재료 데이터베이스
// ─────────────────────────────────────────────

const PHYSICS = {
  m: 0.05,      // 달걀 질량 (kg)
  g: 9.8,       // 중력가속도 (m/s²)
  h: 2.0,       // 낙하 높이 (m)
  F_LIMIT: 30,  // 달걀 파괴 임계력 (N) — 문헌 기반 약 25-35 N
  BASE_DT: 0.008, // 맨바닥 충돌 시간 (s) — 딱딱한 바닥 기준
} as const;

// 충돌 직전 속도: v = √(2gh)
const V_IMPACT = Math.sqrt(2 * PHYSICS.g * PHYSICS.h); // ≈ 6.26 m/s
// 충격량: J = mv (비탄성 충돌 — 달걀이 바닥에서 반발 없이 정지)
const IMPULSE = PHYSICS.m * V_IMPACT; // ≈ 0.313 N·s
// 맨바닥 최대 충격력
const BASE_FORCE = IMPULSE / PHYSICS.BASE_DT; // ≈ 39.1 N
// 안전을 위해 필요한 최소 충돌 시간
const MIN_SAFE_DT = IMPULSE / PHYSICS.F_LIMIT; // ≈ 10.4 ms

// 재료별 Δt 기여값 (실험적 근사값, 단위: s)
// 참고: 두께/밀도가 클수록 충돌 시간 증가
const MATERIAL_DT: Record<string, { label: string; dt: number; desc: string }> = {
  sponge:      { label: '스펀지',   dt: 0.055, desc: '탄성이 높아 충돌 시간 ↑↑' },
  cotton:      { label: '솜',       dt: 0.070, desc: '섬유 구조가 충격을 분산' },
  bubble_wrap: { label: '뽁뽁이',   dt: 0.040, desc: '공기층이 완충 역할' },
  straw:       { label: '빨대',     dt: 0.030, desc: '구조적 강성으로 힘 분산' },
};

// ─────────────────────────────────────────────
// 2. 물리 계산 엔진 (AI와 완전히 분리)
// ─────────────────────────────────────────────

interface PhysicsResult {
  dt: number;        // 총 충돌 시간 (s)
  force: number;     // 최대 충격력 (N)
  impulse: number;   // 충격량 (N·s) — 항상 동일
  success: boolean;
  // 실패 시 역산 힌트
  neededDtMs: number;   // 성공을 위해 필요한 최소 충돌 시간 (ms)
  currentDtMs: number;  // 현재 충돌 시간 (ms)
  missingDtMs: number;  // 부족한 충돌 시간 (ms)
}

function calculatePhysics(
  floorMaterials: string[],
  eggWrappings: string[]
): PhysicsResult {
  let dt = PHYSICS.BASE_DT;

  floorMaterials.forEach((mat) => {
    dt += MATERIAL_DT[mat]?.dt ?? 0;
  });
  eggWrappings.forEach((mat) => {
    dt += MATERIAL_DT[mat]?.dt ?? 0;
  });

  const force = IMPULSE / dt;
  const success = force <= PHYSICS.F_LIMIT;

  return {
    dt,
    force,
    impulse: IMPULSE,
    success,
    neededDtMs: MIN_SAFE_DT * 1000,
    currentDtMs: dt * 1000,
    missingDtMs: Math.max(0, (MIN_SAFE_DT - dt) * 1000),
  };
}

// ─────────────────────────────────────────────
// 3. 그래프 데이터 생성
//    - 충격력을 가우시안 곡선으로 근사 (실제 충돌 파형 근사)
//    - 핵심: 두 곡선의 면적(충격량)이 동일함을 보여줌
// ─────────────────────────────────────────────

interface GraphPoint {
  t: number;
  baseForce: number;
  currentForce: number;
}

function buildGraphData(currentDt: number, currentForce: number): GraphPoint[] {
  const N = 120;
  const T_MAX = 0.35; // 그래프 표시 시간 범위 (s)

  return Array.from({ length: N }, (_, i) => {
    const t = (i / (N - 1)) * T_MAX;

    // 가우시안 파형: F(t) = F_peak · exp(-(t-μ)² / 2σ²)
    // 면적 = F_peak · σ · √(2π) ≈ J → 면적 보존 확인용
    const baseSigma = PHYSICS.BASE_DT / 2.4;
    const baseMu = PHYSICS.BASE_DT;
    const baseF = BASE_FORCE * Math.exp(-Math.pow(t - baseMu, 2) / (2 * Math.pow(baseSigma, 2)));

    const curSigma = currentDt / 2.4;
    const curMu = currentDt;
    const curF = currentForce * Math.exp(-Math.pow(t - curMu, 2) / (2 * Math.pow(curSigma, 2)));

    return {
      t: parseFloat(t.toFixed(4)),
      baseForce: parseFloat(Math.max(0, baseF).toFixed(2)),
      currentForce: parseFloat(Math.max(0, curF).toFixed(2)),
    };
  });
}

// ─────────────────────────────────────────────
// 4. 커스텀 Tooltip
// ─────────────────────────────────────────────

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-600 p-3 rounded-xl shadow-2xl text-xs">
      <p className="text-slate-400 mb-1">t = {(label * 1000).toFixed(1)} ms</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }} className="font-mono font-bold">
          {p.name}: {p.value.toFixed(1)} N
        </p>
      ))}
    </div>
  );
};

// ─────────────────────────────────────────────
// 5. 메인 컴포넌트
// ─────────────────────────────────────────────

interface SimData extends PhysicsResult {
  floorMaterials: string[];
  eggWrappings: string[];
  explanation: string;
  scaffolding: string;
}

export default function PhysicsSimulator() {
  const [simData, setSimData] = useState<SimData | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // ✅ 수정: api 경로 명시 (DefaultChatTransport 활용)
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: '/api/physics-ai' }),
  });

  useEffect(() => setIsMounted(true), []);

  // 자동 스크롤
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // AI 파싱 결과 수신 → 물리 계산 수행
  useEffect(() => {
    if (status !== 'ready') return;
    const last = messages[messages.length - 1];
    if (last?.role !== 'assistant') return;

    // AI SDK object part 추출
    const objectPart = last.parts.find((p: any) => p.type === 'object') as any;
    if (!objectPart?.object) return;

    const { floorMaterials = [], eggWrappings = [], explanation = '', scaffolding = '' } =
      objectPart.object;

    // ✅ 핵심: 물리 계산은 여기서 (AI가 아닌 JS 엔진이 담당)
    const physics = calculatePhysics(floorMaterials, eggWrappings);

    setSimData({
      ...physics,
      floorMaterials,
      eggWrappings,
      explanation,
      scaffolding,
    });
  }, [messages, status]);

  const isWorking = status === 'streaming' || status === 'submitted';

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      const input = form.elements.namedItem('input') as HTMLInputElement;
      const text = input.value.trim();
      if (!text || isWorking) return;
      sendMessage({ text });
      input.value = '';
    },
    [sendMessage, isWorking]
  );

  const handleReset = useCallback(() => {
    window.location.reload();
  }, []);

  // 그래프 데이터
  const graphData = buildGraphData(
    simData?.dt ?? PHYSICS.BASE_DT,
    simData?.force ?? BASE_FORCE
  );

  const curveColor = simData
    ? simData.success
      ? '#10b981'
      : '#f43f5e'
    : '#6366f1';

  // ─────────────────────────────────────────────
  // 렌더링
  // ─────────────────────────────────────────────

  return (
    <div className="w-full flex flex-col lg:flex-row bg-white rounded-[40px] shadow-[0_20px_50px_rgba(0,0,0,0.08)] overflow-hidden border border-slate-100 mx-auto">

      {/* ── 왼쪽: 실험 조작 & 대화 ── */}
      <div className="flex-1 flex flex-col bg-white border-r border-slate-100 min-h-[750px]">

        {/* 헤더 */}
        <div className="p-8 border-b border-slate-50">
          <div className="flex justify-between items-center mb-4">
            <div>
              <span className="text-indigo-600 font-black text-xs tracking-widest uppercase mb-1 block">
                충격량이 같을 때 충격 줄이기
              </span>
              <h2 className="text-3xl font-black text-slate-800 leading-tight">
                달걀 낙하 실험
              </h2>
            </div>
            <button
              onClick={handleReset}
              className="p-3 bg-slate-50 text-slate-400 rounded-2xl hover:bg-slate-100 hover:text-indigo-600 transition-all"
              title="초기화"
            >
              <RotateCcw size={20} />
            </button>
          </div>

          {/* 고정 조건 안내 */}
          <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100 flex items-start gap-3 mb-4">
            <Info size={16} className="text-indigo-500 mt-0.5 shrink-0" />
            <p className="text-xs text-indigo-700 leading-relaxed font-medium">
              낙하 높이 <strong>2.0 m</strong> 고정 → 충격량{' '}
              <strong>J = {IMPULSE.toFixed(3)} N·s</strong> 항상 일정.
              충돌 시간을 늘려 힘을 줄여 보세요. (달걀 한계: {PHYSICS.F_LIMIT} N)
            </p>
          </div>

          {/* 재료 힌트 */}
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(MATERIAL_DT).map(([key, mat]) => (
              <div key={key} className="bg-slate-50 rounded-xl px-3 py-2 flex items-center gap-2">
                <span className="text-xs font-black text-slate-700">{mat.label}</span>
                <span className="text-xs text-slate-400">+{(mat.dt * 1000).toFixed(0)} ms</span>
              </div>
            ))}
          </div>
        </div>

        {/* 채팅 영역 */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-8 space-y-4 bg-slate-50/30"
        >
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-slate-300 opacity-60">
              <Zap size={48} className="mb-4" />
              <p className="font-bold text-sm">실험 설계를 입력하세요.</p>
              <p className="text-xs mt-1">예: "바닥에 스펀지를 깔고 달걀을 솜으로 감싸줘"</p>
            </div>
          )}

          {messages.map((m) => {
            // 사용자 메시지
            if (m.role === 'user') {
              const text = (m.parts.find((p: any) => p.type === 'text') as any)?.text ?? '';
              return (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] p-4 rounded-[20px] rounded-tr-none text-sm leading-relaxed bg-indigo-600 text-white shadow-sm">
                    {text}
                  </div>
                </div>
              );
            }

            // AI 메시지: explanation 표시
            const objectPart = m.parts.find((p: any) => p.type === 'object') as any;
            const explanation = objectPart?.object?.explanation;
            const textPart = (m.parts.find((p: any) => p.type === 'text') as any)?.text;
            const displayText = explanation || textPart || '분석 중...';

            return (
              <div key={m.id} className="flex justify-start">
                <div className="max-w-[85%] p-4 rounded-[20px] rounded-tl-none text-sm leading-relaxed bg-white text-slate-700 border border-slate-200 shadow-sm">
                  {displayText}
                </div>
              </div>
            );
          })}

          {isWorking && (
            <div className="flex justify-start">
              <div className="p-4 rounded-[20px] rounded-tl-none bg-white border border-slate-200 shadow-sm">
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="w-2 h-2 bg-slate-300 rounded-full animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 입력창 */}
        <form
          onSubmit={handleSubmit}
          className="p-8 bg-white border-t border-slate-50 flex gap-4"
        >
          <input
            name="input"
            autoComplete="off"
            disabled={isWorking}
            className="flex-1 p-4 bg-slate-50 border-2 border-slate-100 rounded-[18px] outline-none focus:border-indigo-500 focus:bg-white transition-all text-sm font-medium disabled:opacity-50"
            placeholder="예: 바닥에 스펀지를 깔고, 달걀을 뽁뽁이로 감싸줘"
          />
          <button
            type="submit"
            disabled={isWorking}
            className="bg-indigo-600 text-white px-8 rounded-[18px] font-black text-sm shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95 disabled:bg-slate-300 disabled:shadow-none"
          >
            {isWorking ? '분석 중' : '실행'}
          </button>
        </form>
      </div>

      {/* ── 오른쪽: 분석 대시보드 ── */}
      <div className="w-full lg:w-[520px] bg-slate-800 flex flex-col p-8 text-white">

        {/* 대시보드 헤더 */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-indigo-500/20 rounded-xl">
            <Activity size={18} className="text-indigo-300" />
          </div>
          <h3 className="text-lg font-bold tracking-tight">실시간 데이터 분석</h3>
        </div>

        {/* ── 그래프 영역 ── */}
        <div className="bg-slate-900 rounded-[28px] p-6 border border-slate-700 mb-6">
          <div className="flex justify-between items-start mb-1">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              힘 — 시간 그래프
            </h4>
          </div>

          {/* 충격량(면적) 강조 표시 */}
          <div className="flex items-center gap-2 mb-4 p-2 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
            <TrendingDown size={14} className="text-indigo-400 shrink-0" />
            <p className="text-[11px] text-indigo-300 leading-tight">
              <strong>두 곡선의 넓이(충격량) = {IMPULSE.toFixed(3)} N·s 로 항상 동일</strong>
              <br />
              시간이 늘면 높이(힘)가 낮아집니다
            </p>
          </div>

          <div className="h-[240px] w-full">
            {isMounted && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={graphData}
                  margin={{ top: 10, right: 16, left: -8, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#334155"
                  />
                  <XAxis
                    dataKey="t"
                    type="number"
                    domain={[0, 0.35]}
                    tickFormatter={(v) => `${(v * 1000).toFixed(0)}`}
                    tick={{ fill: '#64748b', fontSize: 10 }}
                    axisLine={{ stroke: '#475569' }}
                    tickLine={false}
                    label={{
                      value: '시간 (ms)',
                      position: 'insideBottomRight',
                      offset: -4,
                      fill: '#64748b',
                      fontSize: 10,
                    }}
                  />
                  <YAxis
                    domain={[0, Math.max(BASE_FORCE * 1.1, 50)]}
                    tick={{ fill: '#64748b', fontSize: 10 }}
                    axisLine={{ stroke: '#475569' }}
                    tickLine={false}
                    label={{
                      value: '힘 (N)',
                      angle: -90,
                      position: 'insideLeft',
                      offset: 12,
                      fill: '#64748b',
                      fontSize: 10,
                    }}
                  />

                  {/* 맨바닥 기준 곡선 */}
                  <Area
                    type="monotone"
                    dataKey="baseForce"
                    name="맨바닥"
                    stroke="#475569"
                    fill="#1e293b"
                    strokeWidth={1.5}
                    isAnimationActive={false}
                  />

                  {/* 현재 설계 곡선 */}
                  <Area
                    type="monotone"
                    dataKey="currentForce"
                    name="현재 설계"
                    stroke={curveColor}
                    fill={`${curveColor}18`}
                    strokeWidth={3}
                    isAnimationActive={true}
                    animationDuration={600}
                  />

                  {/* 안전 한계선 */}
                  <ReferenceLine
                    y={PHYSICS.F_LIMIT}
                    stroke="#ef4444"
                    strokeDasharray="5 4"
                    strokeWidth={2}
                    label={{
                      value: `한계 ${PHYSICS.F_LIMIT}N`,
                      position: 'insideTopRight',
                      fill: '#ef4444',
                      fontSize: 10,
                    }}
                  />

                  <Tooltip content={<CustomTooltip />} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* 범례 */}
          <div className="flex gap-4 mt-3 px-1">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <span className="w-3 h-[2px] bg-slate-500 rounded" />
              맨바닥 기준
            </span>
            <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span
                className="w-3 h-[2px] rounded"
                style={{ background: curveColor }}
              />
              현재 설계
            </span>
            <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <span className="w-3 h-[2px] bg-red-500 rounded" style={{ borderTop: '2px dashed' }} />
              안전 한계
            </span>
          </div>
        </div>

        {/* ── 결과 카드 ── */}
        {simData ? (
          <div
            className={`rounded-[28px] border-2 p-6 animate-in fade-in slide-in-from-bottom-4 duration-500 ${
              simData.success
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-rose-500/10 border-rose-500/30'
            }`}
          >
            {/* 상태 */}
            <div className="flex items-center gap-3 mb-4">
              {simData.success ? (
                <CheckCircle2 size={22} className="text-emerald-400" />
              ) : (
                <ShieldAlert size={22} className="text-rose-400" />
              )}
              <h4
                className={`text-xl font-black tracking-tight ${
                  simData.success ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {simData.success ? '실험 성공 · 안전 착지' : '실험 실패 · 달걀 파손'}
              </h4>
            </div>

            {/* 비계(scaffolding) 메시지 */}
            <div className="bg-black/20 rounded-2xl p-4 mb-5">
              <p className="text-xs text-slate-300 italic leading-relaxed">
                "{simData.scaffolding}"
              </p>
            </div>

            {/* ── 역산 힌트 (실패 시만 표시) ── */}
            {!simData.success && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 mb-5">
                <p className="text-[11px] font-black text-amber-400 uppercase tracking-wider mb-2">
                  목표 달성 조건
                </p>
                <p className="text-xs text-amber-200 leading-relaxed">
                  현재 충돌 시간:{' '}
                  <strong>{simData.currentDtMs.toFixed(1)} ms</strong>
                  <br />
                  필요한 최소 시간:{' '}
                  <strong>{simData.neededDtMs.toFixed(1)} ms</strong>
                  <br />
                  <span className="text-amber-400">
                    앞으로 <strong>{simData.missingDtMs.toFixed(1)} ms</strong>를 더 늘려야
                    합니다.
                  </span>
                  <br />
                  <span className="text-slate-400 text-[10px] mt-1 block">
                    F = J / Δt = {IMPULSE.toFixed(3)} / Δt ≤ {PHYSICS.F_LIMIT} N
                  </span>
                </p>
              </div>
            )}

            {/* 재료 요약 */}
            <div className="flex flex-col gap-1.5 mb-5">
              <div className="flex items-start gap-2">
                <span className="text-[10px] font-black text-slate-500 uppercase w-14 pt-0.5 shrink-0">
                  바닥 재료
                </span>
                <div className="flex flex-wrap gap-1">
                  {simData.floorMaterials.length > 0 ? (
                    simData.floorMaterials.map((m) => (
                      <span
                        key={m}
                        className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-md text-[10px] font-bold"
                      >
                        {MATERIAL_DT[m]?.label ?? m}
                      </span>
                    ))
                  ) : (
                    <span className="text-[10px] text-slate-600 italic">맨바닥</span>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-[10px] font-black text-slate-500 uppercase w-14 pt-0.5 shrink-0">
                  계란 포장
                </span>
                <div className="flex flex-wrap gap-1">
                  {simData.eggWrappings.length > 0 ? (
                    simData.eggWrappings.map((m) => (
                      <span
                        key={m}
                        className="px-2 py-0.5 bg-teal-500/20 text-teal-300 border border-teal-500/30 rounded-md text-[10px] font-bold"
                      >
                        {MATERIAL_DT[m]?.label ?? m}
                      </span>
                    ))
                  ) : (
                    <span className="text-[10px] text-slate-600 italic">감싸지 않음</span>
                  )}
                </div>
              </div>
            </div>

            {/* 수치 카드 */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-black/20 p-4 rounded-2xl">
                <span className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                  충돌 시간
                </span>
                <span className="text-xl font-mono font-bold text-white">
                  {(simData.dt * 1000).toFixed(1)} ms
                </span>
              </div>
              <div className="bg-black/20 p-4 rounded-2xl">
                <span className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                  최대 힘
                </span>
                <span
                  className="text-xl font-mono font-bold"
                  style={{ color: simData.success ? '#10b981' : '#f43f5e' }}
                >
                  {simData.force.toFixed(1)} N
                </span>
              </div>
              <div className="bg-black/20 p-4 rounded-2xl col-span-2">
                <span className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                  충격량 J = mv (고정값)
                </span>
                <span className="text-xl font-mono font-bold text-indigo-300">
                  {simData.impulse.toFixed(3)} N·s
                </span>
                <span className="text-[10px] text-slate-500 block mt-1">
                  = {PHYSICS.m} kg × {V_IMPACT.toFixed(2)} m/s (낙하 후 속도)
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="border-2 border-dashed border-slate-700 rounded-[28px] p-10 text-center">
              <p className="text-slate-500 font-bold text-sm leading-relaxed break-keep">
                실행 버튼을 눌러<br />물리 수치를 확인하세요.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
