'use client';

// =====================================================================
// PhysicsSimulator.tsx — 달걀 낙하 실험 (라운드제)
//
// 학습 목표:
//   충격량 J = m√(2gh) 는 질량·높이에 따라 달라지며,
//   F = J/Δt 이므로 Δt를 늘려야 힘을 줄일 수 있다.
//
// 라운드 구조:
//   라운드마다 달걀 무게·낙하 높이가 달라짐
//   → 이전 성공 조합이 다음 라운드에서 실패 가능
//   → "왜 같은 재료인데 실패했지?" 를 통해 J 공식 체득
//
// 난이도 핵심 (수량·두께):
//   재료 명칭만으로는 절대 성공 불가
//   구체적 두께·개수를 명시해야 목표 Δt 달성 가능
//
// 물리 모델 (비탄성 충돌):
//   v = √(2gh),  J = mv,  F = J/Δt,  파괴 임계: 30 N
// =====================================================================

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import { RotateCcw, Send, TrendingDown, Lightbulb, ChevronRight, Trophy, AlertCircle } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────
// 1. 라운드 정의
// ─────────────────────────────────────────────────────────────────────
interface RoundConfig {
  round: number;
  label: string;
  h: number;        // 낙하 높이 m
  m: number;        // 달걀 질량 kg
  situation: string;
  hint: string;     // 라운드 도입 힌트
}

const ROUNDS: RoundConfig[] = [
  {
    round: 1,
    label: '1라운드 — 입문',
    h: 1.5, m: 0.050,
    situation: '높이 1.5 m에서 일반 달걀(50 g)을 떨어뜨립니다.',
    hint: '충격량 J = mv = m√(2gh) 입니다. 지금 높이와 무게로 J를 계산해 보세요.',
  },
  {
    round: 2,
    label: '2라운드 — 높이 증가',
    h: 2.0, m: 0.050,
    situation: '높이가 2.0 m로 높아졌습니다. 달걀 무게는 동일(50 g).',
    hint: '높이가 커지면 v = √(2gh)가 달라집니다. 1라운드와 J를 비교해 보세요.',
  },
  {
    round: 3,
    label: '3라운드 — 무거운 달걀',
    h: 2.0, m: 0.080,
    situation: '높이는 2.0 m 그대로지만 달걀이 80 g으로 무거워졌습니다.',
    hint: '높이가 같아도 m이 크면 J가 달라집니다. 2라운드 성공 조합을 그대로 쓰면 어떻게 될까요?',
  },
  {
    round: 4,
    label: '4라운드 — 최종 도전',
    h: 2.5, m: 0.080,
    situation: '높이 2.5 m, 달걀 80 g. 최고 난이도입니다.',
    hint: 'J = m√(2gh). 지금까지 배운 내용을 모두 활용해 보세요.',
  },
];

// ─────────────────────────────────────────────────────────────────────
// 2. 물리 상수
// ─────────────────────────────────────────────────────────────────────
const F_LIMIT  = 30;   // 달걀 파괴 임계력 N (문헌: 25–35 N)
const BASE_DT  = 0.008; // 맨바닥 충돌 시간 s

function getRoundPhysics(cfg: RoundConfig) {
  const v      = Math.sqrt(2 * 9.8 * cfg.h);
  const J      = cfg.m * v;
  const baseF  = J / BASE_DT;
  const minDt  = J / F_LIMIT;
  return { v, J, baseF, minDt };
}

// ─────────────────────────────────────────────────────────────────────
// 3. 재료 특성 (두께 1 cm, 수량 1개 기준 Δt 기여 ms)
//
// 난이도 설계:
//   기본값(수량=1, 두께=1cm)으로는 모든 라운드에서 부족
//   → 구체적 수치를 말해야만 성공 가능
//
// 라운드별 성공 예시 (참고):
//   R1: 솜 4cm(floor) + 뽁뽁이 2겹(wrap) → ~11ms ✓
//   R2: 솜 5cm + 스펀지 3cm              → ~14ms ✓
//   R3: 솜 6cm + 스펀지 5cm              → ~19ms ✓ (J 크므로 더 필요)
//   R4: 솜 8cm + 스펀지 6cm              → ~23ms ✓
// ─────────────────────────────────────────────────────────────────────
type MatType = 'sponge' | 'foam' | 'cotton' | 'bubble_wrap' | 'straw' | 'cardboard' | 'other';

const MAT_PROPS: Record<MatType, { label: string; dtPerCmPerUnit: number }> = {
  sponge:      { label: '스펀지',    dtPerCmPerUnit: 1.10 },
  foam:        { label: '폼 패드',   dtPerCmPerUnit: 0.90 },
  cotton:      { label: '솜',        dtPerCmPerUnit: 1.40 },
  bubble_wrap: { label: '뽁뽁이',   dtPerCmPerUnit: 0.80 },
  straw:       { label: '빨대',      dtPerCmPerUnit: 0.06 },
  cardboard:   { label: '골판지',    dtPerCmPerUnit: 0.50 },
  other:       { label: '기타',      dtPerCmPerUnit: 0.40 },
};

// ─────────────────────────────────────────────────────────────────────
// 4. AI 파싱 결과 타입
// ─────────────────────────────────────────────────────────────────────
interface ParsedMaterial {
  type: MatType;
  quantity: number;
  thicknessCm: number;
  location: 'floor' | 'wrap' | 'both';
}
interface AIOutput {
  materials: ParsedMaterial[];
  mentorComment: string;
}

// ─────────────────────────────────────────────────────────────────────
// 5. 물리 계산 엔진
// ─────────────────────────────────────────────────────────────────────
interface PhysicsResult {
  dt: number;
  dtMs: number;
  force: number;
  impulse: number;
  success: boolean;
  neededDtMs: number;
  missingDtMs: number;
  reduction: number;
  breakdown: { label: string; dtMs: number }[];
}

function calcPhysics(materials: ParsedMaterial[], J: number, minDt: number): PhysicsResult {
  let dt = BASE_DT;
  const breakdown: { label: string; dtMs: number }[] = [];

  materials.forEach(mat => {
    const props  = MAT_PROPS[mat.type];
    const dtMs   = props.dtPerCmPerUnit * mat.thicknessCm * mat.quantity;
    dt += dtMs / 1000;
    if (dtMs >= 0.1) breakdown.push({ label: `${props.label} ${mat.quantity}개·${mat.thicknessCm}cm`, dtMs });
  });

  const baseF   = J / BASE_DT;
  const force   = J / dt;
  const success = force <= F_LIMIT;

  return {
    dt, dtMs: dt * 1000, force, impulse: J, success,
    neededDtMs:  minDt * 1000,
    missingDtMs: Math.max(0, (minDt - dt) * 1000),
    reduction:   Math.round((1 - force / baseF) * 100),
    breakdown,
  };
}

// ─────────────────────────────────────────────────────────────────────
// 6. 비계 힌트 (실패 횟수·라운드 맥락 반영)
// ─────────────────────────────────────────────────────────────────────
function getScaffold(result: PhysicsResult, failCount: number, cfg: RoundConfig): string {
  const { J, minDt } = getRoundPhysics(cfg);
  const missing = result.missingDtMs.toFixed(1);
  const needed  = result.neededDtMs.toFixed(1);

  if (failCount === 1)
    return `이번 라운드의 충격량은 J = ${cfg.m} × √(2 × 9.8 × ${cfg.h}) = ${J.toFixed(3)} N·s 입니다. F = J/Δt 에서 F ≤ ${F_LIMIT} N이 되려면 Δt를 어떻게 해야 할까요?`;
  if (failCount === 2)
    return `현재 Δt = ${result.dtMs.toFixed(1)} ms, 필요한 Δt ≥ ${needed} ms. 앞으로 ${missing} ms 가 더 필요합니다. 재료를 더 두껍게 하거나 양을 늘려보세요.`;
  if (failCount === 3)
    return `힌트: 솜은 1cm당 +1.4 ms, 스펀지는 +1.1 ms를 더해줍니다. ${missing} ms 가 부족한데, 어떤 재료를 얼마나 추가하면 될까요?`;
  return `F = ${J.toFixed(3)} ÷ Δt ≤ ${F_LIMIT} N → Δt ≥ ${needed} ms. 현재 ${result.dtMs.toFixed(1)} ms, ${missing} ms 부족. 두께나 개수를 구체적으로 명시해 보세요.`;
}

// ─────────────────────────────────────────────────────────────────────
// 7. 그래프 데이터
// ─────────────────────────────────────────────────────────────────────
function buildGraph(dt: number, J: number) {
  const baseF  = J / BASE_DT;
  const curF   = J / dt;
  const N = 160;
  const T_END = Math.max(0.5, dt * 6);

  return Array.from({ length: N }, (_, i) => {
    const t = (i / (N - 1)) * T_END;
    const gauss = (mu: number, sig: number, peak: number) =>
      peak * Math.exp(-((t - mu) ** 2) / (2 * sig ** 2));
    return {
      t:            parseFloat(t.toFixed(4)),
      baseForce:    parseFloat(Math.max(0, gauss(BASE_DT, BASE_DT / 2.5, baseF)).toFixed(2)),
      currentForce: parseFloat(Math.max(0, gauss(dt, dt / 2.5, curF)).toFixed(2)),
    };
  });
}

// ─────────────────────────────────────────────────────────────────────
// 8. 탐구 기록 타입
// ─────────────────────────────────────────────────────────────────────
interface TurnResult {
  messageId: string;
  round: number;
  physics: PhysicsResult;
  aiOutput: AIOutput;
}

// ─────────────────────────────────────────────────────────────────────
// 9. 커스텀 툴팁
// ─────────────────────────────────────────────────────────────────────
const GraphTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-600 px-3 py-2 rounded-xl text-xs shadow-xl">
      <p className="text-slate-400 mb-1">t = {(label * 1000).toFixed(1)} ms</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }} className="font-mono font-semibold">
          {p.name}: {Number(p.value).toFixed(1)} N
        </p>
      ))}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────
// 10. 메인 컴포넌트
// ─────────────────────────────────────────────────────────────────────
export default function PhysicsSimulator() {
  const [currentRound, setCurrentRound] = useState(0);          // 0-indexed
  const [turnResults,  setTurnResults]  = useState<TurnResult[]>([]);
  const [isMounted,    setIsMounted]    = useState(false);
  const [inputVal,     setInputVal]     = useState('');
  const [showRoundIntro, setShowRoundIntro] = useState(true);
  const chatRef  = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setIsMounted(true), []);

  const cfg      = ROUNDS[currentRound];
  const roundPhy = getRoundPhysics(cfg);

  const { messages, sendMessage, status, setMessages } = useChat({
    transport: new DefaultChatTransport({ api: '/api/physics-ai' }),
  });

  const isWorking = status === 'streaming' || status === 'submitted';

  // ── AI 응답 수신 → 물리 계산 ──────────────────────────────────
  useEffect(() => {
    if (status !== 'ready') return;
    const last = messages[messages.length - 1];
    if (!last || last.role !== 'assistant') return;
    if (turnResults.some(r => r.messageId === last.id)) return;

    const objPart = last.parts.find((p: any) => p.type === 'object') as any;
    if (!objPart?.object) return;

    const aiOutput = objPart.object as AIOutput;
    const physics  = calcPhysics(aiOutput.materials ?? [], roundPhy.J, roundPhy.minDt);

    setTurnResults(prev => [...prev, {
      messageId: last.id,
      round: currentRound,
      physics,
      aiOutput,
    }]);
  }, [messages, status, turnResults, currentRound, roundPhy.J, roundPhy.minDt]);

  // ── 자동 스크롤 ──────────────────────────────────────────────
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, turnResults, showRoundIntro]);

  // ── 전송 (라운드 맥락 포함) ──────────────────────────────────
  const handleSend = useCallback(() => {
    const text = inputVal.trim();
    if (!text || isWorking) return;

    // 라운드 조건을 system 메시지처럼 앞에 붙여서 전송
    const contextualText = `[라운드 ${cfg.round}: 높이 ${cfg.h}m, 달걀 ${cfg.m * 1000}g, J≈${roundPhy.J.toFixed(3)}N·s] ${text}`;
    sendMessage({ text: contextualText });
    setInputVal('');
    inputRef.current?.focus();
  }, [inputVal, isWorking, sendMessage, cfg, roundPhy.J]);

  // ── 다음 라운드 ──────────────────────────────────────────────
  const goNextRound = useCallback(() => {
    if (currentRound >= ROUNDS.length - 1) return;
    setCurrentRound(r => r + 1);
    setShowRoundIntro(true);
    setMessages([]);   // 채팅 초기화
  }, [currentRound, setMessages]);

  // ── 전체 초기화 ──────────────────────────────────────────────
  const handleReset = useCallback(() => window.location.reload(), []);

  // ── 현재 라운드 결과만 ────────────────────────────────────────
  const roundResults  = turnResults.filter(r => r.round === currentRound);
  const latestResult  = roundResults[roundResults.length - 1]?.physics ?? null;
  const roundFailCount = roundResults.filter(r => !r.physics.success).length;
  const roundSuccess   = roundResults.some(r => r.physics.success);

  const graphDt    = latestResult?.dt    ?? BASE_DT;
  const graphData  = buildGraph(graphDt, roundPhy.J);
  const curveColor = latestResult
    ? (latestResult.success ? '#10b981' : '#f43f5e')
    : '#6366f1';

  // ─────────────────────────────────────────────────────────────
  // 렌더
  // ─────────────────────────────────────────────────────────────
  return (
    <div className="w-full flex flex-col lg:flex-row bg-white rounded-[40px] shadow-[0_20px_60px_rgba(0,0,0,0.08)] overflow-hidden border border-slate-100">

      {/* ═══ 왼쪽: 실험 채팅 영역 ═══ */}
      <div className="flex-1 flex flex-col min-h-[720px]">

        {/* 헤더 */}
        <div className="px-8 pt-7 pb-5 border-b border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-indigo-500 font-black text-[11px] tracking-[0.25em] uppercase mb-1">
                통합과학1 · 충격량과 운동량
              </p>
              <h1 className="text-2xl font-black text-slate-800">달걀 낙하 실험</h1>
            </div>
            <button onClick={handleReset}
              className="p-2.5 rounded-2xl bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-500 transition-all"
              title="처음부터">
              <RotateCcw size={18} />
            </button>
          </div>

          {/* 라운드 진행 바 */}
          <div className="flex items-center gap-2">
            {ROUNDS.map((r, i) => {
              const rDone    = turnResults.some(tr => tr.round === i && tr.physics.success);
              const rCurrent = i === currentRound;
              return (
                <div key={r.round} className="flex items-center gap-2">
                  <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                    rCurrent ? 'bg-indigo-600 text-white' :
                    rDone    ? 'bg-emerald-100 text-emerald-700' :
                               'bg-slate-100 text-slate-400'
                  }`}>
                    {rDone ? <Trophy size={10} /> : <span>{r.round}</span>}
                    <span>R{r.round}</span>
                  </div>
                  {i < ROUNDS.length - 1 && <ChevronRight size={12} className="text-slate-300" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* 채팅 영역 */}
        <div ref={chatRef} className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-50/40">

          {/* 라운드 도입 카드 */}
          {showRoundIntro && (
            <div className="bg-white border-2 border-indigo-200 rounded-3xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <span className="bg-indigo-600 text-white text-[11px] font-black px-3 py-1 rounded-full">
                  {cfg.label}
                </span>
              </div>

              {/* 이전 라운드와 변경 포인트 강조 */}
              {currentRound > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 mb-4 flex gap-2">
                  <AlertCircle size={15} className="text-amber-500 mt-0.5 shrink-0" />
                  <p className="text-amber-800 text-xs leading-relaxed font-medium">
                    {currentRound === 1 && `높이가 ${ROUNDS[0].h}m → ${cfg.h}m로 높아졌습니다. 충격량(J)이 어떻게 달라질까요?`}
                    {currentRound === 2 && `높이는 그대로지만 달걀 무게가 ${ROUNDS[1].m * 1000}g → ${cfg.m * 1000}g으로 늘었습니다. J = mv 에서 무엇이 달라질까요?`}
                    {currentRound === 3 && `높이도 ${ROUNDS[2].h}m → ${cfg.h}m, 무게도 ${ROUNDS[2].m * 1000}g 그대로. 두 변수가 모두 커졌을 때 J는?`}
                  </p>
                </div>
              )}

              <div className="bg-slate-50 rounded-2xl p-4 mb-4">
                <p className="text-slate-800 text-sm leading-relaxed font-medium mb-3">🥚 {cfg.situation}</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: '낙하 높이',  value: `${cfg.h} m`,                     color: 'text-slate-800' },
                    { label: '달걀 무게',  value: `${cfg.m * 1000} g`,               color: 'text-slate-800' },
                    { label: '충격량 J',   value: `${roundPhy.J.toFixed(3)} N·s`,    color: 'text-indigo-700' },
                    { label: '맨바닥 힘',  value: `${roundPhy.baseF.toFixed(1)} N`,  color: 'text-rose-700'   },
                    { label: '파괴 한계',  value: `${F_LIMIT} N`,                    color: 'text-rose-600'   },
                    { label: '목표 Δt',    value: `≥ ${(roundPhy.minDt*1000).toFixed(1)} ms`, color: 'text-emerald-700' },
                  ].map(c => (
                    <div key={c.label} className="bg-white rounded-xl p-2.5 text-center border border-slate-200">
                      <p className="text-slate-400 text-[10px] font-bold uppercase mb-0.5">{c.label}</p>
                      <p className={`font-black text-sm ${c.color}`}>{c.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-start gap-2 bg-blue-50 rounded-2xl p-3">
                <span className="text-blue-500 text-base">💡</span>
                <p className="text-blue-800 text-xs leading-relaxed">{cfg.hint}</p>
              </div>

              <button
                onClick={() => setShowRoundIntro(false)}
                className="w-full mt-4 bg-indigo-600 text-white py-3 rounded-2xl font-black text-sm hover:bg-indigo-700 transition-all active:scale-[0.98] shadow-md shadow-indigo-200"
              >
                실험 설계 시작 →
              </button>
            </div>
          )}

          {/* 초기 안내 (라운드 도입 닫은 후) */}
          {!showRoundIntro && messages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
              <div className="text-4xl">🥚</div>
              <p className="text-slate-600 font-bold text-sm">설계안을 자유롭게 입력하세요</p>
              <div className="bg-white border border-slate-200 rounded-2xl p-4 max-w-sm">
                <p className="text-slate-500 text-[11px] font-bold uppercase tracking-wider mb-2">예시</p>
                <p className="text-slate-500 text-xs leading-relaxed italic">
                  "바닥에 스펀지 5cm를 깔고,<br />달걀을 솜으로 3cm 두께로 감싸줘"
                </p>
              </div>
              <p className="text-slate-400 text-xs">재료의 두께·개수를 구체적으로 명시할수록 정확한 결과가 나옵니다.</p>
            </div>
          )}

          {/* 메시지 */}
          {messages.map((msg) => {
            if (msg.role === 'user') {
              // 라운드 컨텍스트 접두사 제거 후 표시
              const raw  = (msg.parts.find((p: any) => p.type === 'text') as any)?.text ?? '';
              const text = raw.replace(/^\[라운드 \d+:.*?\] /, '');
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[80%] bg-indigo-600 text-white px-5 py-3.5 rounded-[20px] rounded-tr-sm text-sm leading-relaxed shadow-sm">
                    {text}
                  </div>
                </div>
              );
            }

            const turn = turnResults.find(r => r.messageId === msg.id);

            return (
              <div key={msg.id} className="flex justify-start">
                <div className="max-w-[88%] space-y-3">

                  {/* 멘토 코멘트 */}
                  <div className="bg-white border border-slate-200 px-5 py-4 rounded-[20px] rounded-tl-sm text-sm text-slate-700 leading-relaxed shadow-sm">
                    {turn
                      ? turn.aiOutput.mentorComment
                      : <div className="flex gap-1">{[0,1,2].map(i => (
                          <div key={i} className="w-2 h-2 bg-slate-300 rounded-full animate-bounce"
                            style={{ animationDelay: `${i * 0.15}s` }} />
                        ))}</div>
                    }
                  </div>

                  {/* 실험 결과 */}
                  {turn && (() => {
                    const r = turn.physics;
                    // 이 turn까지의 이번 라운드 실패 횟수
                    const turnIdx = roundResults.findIndex(tr => tr.messageId === turn.messageId);
                    const failUpToHere = roundResults.slice(0, turnIdx + 1).filter(tr => !tr.physics.success).length;

                    return (
                      <div className={`rounded-[20px] rounded-tl-sm border-2 overflow-hidden ${r.success ? 'border-emerald-300' : 'border-rose-300'}`}>

                        {/* 헤더 */}
                        <div className={`px-5 py-3 flex items-center gap-2 ${r.success ? 'bg-emerald-50' : 'bg-rose-50'}`}>
                          <span className="text-xl">{r.success ? '🎉' : '💥'}</span>
                          <span className={`font-black text-sm ${r.success ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {r.success ? `${cfg.label} 성공! 달걀 안전 착지` : '달걀 파손 — 힘이 너무 컸습니다'}
                          </span>
                        </div>

                        {/* 수치 */}
                        <div className="bg-slate-800 px-5 py-4 grid grid-cols-3 gap-3">
                          {[
                            { lbl: '충돌 시간', val: `${r.dtMs.toFixed(1)} ms`,  col: 'text-slate-100' },
                            { lbl: '최대 힘',   val: `${r.force.toFixed(1)} N`,  col: r.success ? 'text-emerald-400' : 'text-rose-400' },
                            { lbl: '힘 감소율', val: `${r.reduction}%`,           col: 'text-indigo-300' },
                          ].map(c => (
                            <div key={c.lbl}>
                              <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wide mb-0.5">{c.lbl}</p>
                              <p className={`font-mono font-black text-base ${c.col}`}>{c.val}</p>
                            </div>
                          ))}
                        </div>

                        {/* 재료별 기여 */}
                        {r.breakdown.length > 0 && (
                          <div className="bg-slate-900 px-5 py-3">
                            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">재료별 Δt 기여</p>
                            <div className="flex flex-wrap gap-x-3 gap-y-1">
                              <span className="text-[11px] text-slate-600 font-mono">맨바닥 +{(BASE_DT * 1000).toFixed(0)}ms</span>
                              {r.breakdown.map((b, i) => (
                                <span key={i} className="text-[11px] text-indigo-400 font-mono">+{b.label} +{b.dtMs.toFixed(1)}ms</span>
                              ))}
                              <span className="text-[11px] text-slate-200 font-black font-mono">= {r.dtMs.toFixed(1)}ms 합계</span>
                            </div>
                          </div>
                        )}

                        {/* 실패 힌트 */}
                        {!r.success && (
                          <div className="bg-amber-50 border-t border-amber-200 px-5 py-3.5">
                            <div className="flex gap-2 items-start">
                              <Lightbulb size={14} className="text-amber-500 mt-0.5 shrink-0" />
                              <div>
                                <p className="text-amber-700 text-[10px] font-black uppercase tracking-wider mb-1">
                                  생각해 보기 ({failUpToHere}번째 실패)
                                </p>
                                <p className="text-amber-900 text-xs leading-relaxed">
                                  {getScaffold(r, failUpToHere, cfg)}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 성공 시 다음 라운드 버튼 */}
                        {r.success && currentRound < ROUNDS.length - 1 && (
                          <div className="bg-emerald-50 border-t border-emerald-200 px-5 py-4">
                            <p className="text-emerald-700 text-xs mb-3 font-medium">
                              다음 라운드에서는 조건이 달라집니다. 같은 설계가 통할까요?
                            </p>
                            <button onClick={goNextRound}
                              className="w-full bg-emerald-600 text-white py-2.5 rounded-xl font-black text-sm hover:bg-emerald-700 transition-all active:scale-[0.98]">
                              {ROUNDS[currentRound + 1].label} 도전 →
                            </button>
                          </div>
                        )}

                        {/* 최종 라운드 완료 */}
                        {r.success && currentRound === ROUNDS.length - 1 && (
                          <div className="bg-indigo-50 border-t border-indigo-200 px-5 py-4 text-center">
                            <p className="text-indigo-700 font-black text-sm mb-1">🏆 모든 라운드 완료!</p>
                            <p className="text-indigo-600 text-xs">J = m√(2gh), F = J/Δt 를 완전히 이해했습니다.</p>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            );
          })}

          {/* 로딩 */}
          {isWorking && (
            <div className="flex justify-start">
              <div className="bg-white border border-slate-200 px-5 py-4 rounded-[20px] rounded-tl-sm shadow-sm">
                <div className="flex gap-1">
                  {[0,1,2].map(i => (
                    <div key={i} className="w-2 h-2 bg-slate-300 rounded-full animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 입력창 */}
        <div className="p-6 border-t border-slate-100 bg-white">
          {showRoundIntro ? (
            <p className="text-center text-slate-400 text-sm py-2">라운드 도입을 먼저 확인하세요 ↑</p>
          ) : (
            <div className="flex gap-3">
              <input
                ref={inputRef}
                value={inputVal}
                onChange={e => setInputVal(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                disabled={isWorking}
                className="flex-1 px-5 py-3.5 bg-slate-50 border-2 border-slate-100 rounded-2xl text-sm outline-none focus:border-indigo-400 focus:bg-white transition-all disabled:opacity-50 placeholder:text-slate-300"
                placeholder="예: 바닥에 스펀지 5cm 깔고, 달걀을 솜 4cm로 감싸줘"
              />
              <button onClick={handleSend}
                disabled={isWorking || !inputVal.trim()}
                className="px-6 bg-indigo-600 text-white rounded-2xl font-black text-sm hover:bg-indigo-700 transition-all active:scale-95 disabled:bg-slate-200 disabled:text-slate-400 shadow-lg shadow-indigo-200 disabled:shadow-none flex items-center gap-2">
                <Send size={16} />
                {isWorking ? '분석 중' : '실험'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ═══ 오른쪽: 데이터 대시보드 ═══ */}
      <div className="w-full lg:w-[460px] bg-slate-900 text-white flex flex-col p-7">

        <div className="flex items-center gap-2 mb-5">
          <TrendingDown size={16} className="text-indigo-400" />
          <h3 className="text-sm font-black uppercase tracking-widest text-slate-300">실시간 분석</h3>
        </div>

        {/* 라운드 변화 비교 (R2 이후) */}
        {currentRound > 0 && (
          <div className="bg-slate-800 rounded-2xl p-4 border border-slate-700 mb-4">
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-3">라운드별 충격량 비교</p>
            <div className="space-y-2">
              {ROUNDS.slice(0, currentRound + 1).map((r, i) => {
                const rPhy = getRoundPhysics(r);
                const isCurrent = i === currentRound;
                return (
                  <div key={r.round} className={`flex items-center gap-2 text-xs rounded-xl px-3 py-2 ${isCurrent ? 'bg-indigo-500/20 border border-indigo-500/30' : 'bg-slate-900'}`}>
                    <span className={`font-bold w-5 ${isCurrent ? 'text-indigo-300' : 'text-slate-500'}`}>R{r.round}</span>
                    <span className="text-slate-500 w-16">{r.h}m / {r.m*1000}g</span>
                    <span className={`font-mono font-black flex-1 ${isCurrent ? 'text-indigo-300' : 'text-slate-500'}`}>
                      J = {rPhy.J.toFixed(3)} N·s
                    </span>
                    {turnResults.some(tr => tr.round === i && tr.physics.success) && (
                      <Trophy size={12} className="text-emerald-400" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 그래프 */}
        <div className="bg-slate-800 rounded-2xl p-5 border border-slate-700 mb-4 flex-shrink-0">
          <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-3 mb-4">
            <p className="text-indigo-300 text-[11px] font-bold leading-snug">
              두 곡선의 넓이(충격량) = <strong className="text-white">{roundPhy.J.toFixed(3)} N·s</strong> 항상 동일<br />
              <span className="text-indigo-400 font-normal">시간(폭)이 늘면 높이(힘)가 낮아집니다</span>
            </p>
          </div>
          <div className="h-[180px]">
            {isMounted && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={graphData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                  <XAxis dataKey="t" type="number" domain={[0, 'auto']}
                    tickFormatter={v => `${(v * 1000).toFixed(0)}`}
                    tick={{ fill: '#64748b', fontSize: 10 }} axisLine={{ stroke: '#475569' }} tickLine={false}
                    label={{ value: '시간 (ms)', position: 'insideBottomRight', offset: -4, fill: '#64748b', fontSize: 10 }} />
                  <YAxis domain={[0, Math.ceil(roundPhy.baseF * 1.2 / 10) * 10]}
                    tick={{ fill: '#64748b', fontSize: 10 }} axisLine={{ stroke: '#475569' }} tickLine={false}
                    label={{ value: '힘 (N)', angle: -90, position: 'insideLeft', offset: 14, fill: '#64748b', fontSize: 10 }} />
                  <Area type="monotone" dataKey="baseForce"    name="맨바닥"   stroke="#475569" fill="#1e293b" strokeWidth={1.5} isAnimationActive={false} />
                  <Area type="monotone" dataKey="currentForce" name="현재 설계" stroke={curveColor} fill={`${curveColor}15`} strokeWidth={3} animationDuration={500} />
                  <ReferenceLine y={F_LIMIT} stroke="#ef4444" strokeDasharray="5 4" strokeWidth={2}
                    label={{ value: `한계 ${F_LIMIT}N`, position: 'insideTopRight', fill: '#ef4444', fontSize: 10 }} />
                  <Tooltip content={<GraphTooltip />} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="flex gap-4 mt-2">
            {[{ c: '#475569', l: '맨바닥' }, { c: curveColor, l: '현재 설계' }, { c: '#ef4444', l: '안전 한계' }].map(x => (
              <span key={x.l} className="flex items-center gap-1.5 text-[10px] text-slate-500">
                <span className="w-3 h-[2px] rounded" style={{ background: x.c }} />{x.l}
              </span>
            ))}
          </div>
        </div>

        {/* 현재 라운드 수치 */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          {[
            { label: '충격량 J', value: `${roundPhy.J.toFixed(3)} N·s`, sub: `${cfg.m*1000}g × ${roundPhy.v.toFixed(2)} m/s`, color: 'text-indigo-300' },
            { label: '목표 Δt', value: `≥ ${(roundPhy.minDt*1000).toFixed(1)} ms`, sub: 'F ≤ 30N 달성 조건', color: 'text-emerald-300' },
            {
              label: '현재 Δt',
              value: latestResult ? `${latestResult.dtMs.toFixed(1)} ms` : `${BASE_DT * 1000} ms`,
              sub: latestResult ? (latestResult.success ? '✓ 달성' : `${latestResult.missingDtMs.toFixed(1)} ms 부족`) : '맨바닥 기준',
              color: latestResult?.success ? 'text-emerald-300' : 'text-slate-200',
            },
            {
              label: '최대 힘',
              value: latestResult ? `${latestResult.force.toFixed(1)} N` : `${roundPhy.baseF.toFixed(1)} N`,
              sub: latestResult ? `기준 대비 ${latestResult.reduction}% 감소` : '맨바닥 기준',
              color: latestResult ? (latestResult.success ? 'text-emerald-300' : 'text-rose-300') : 'text-slate-200',
            },
          ].map(c => (
            <div key={c.label} className="bg-slate-800 rounded-2xl p-3.5 border border-slate-700">
              <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wide mb-1">{c.label}</p>
              <p className={`font-mono font-black text-sm ${c.color}`}>{c.value}</p>
              <p className="text-slate-600 text-[10px] mt-0.5">{c.sub}</p>
            </div>
          ))}
        </div>

        {/* 탐구 기록 */}
        {roundResults.length > 0 && (
          <div className="mb-4">
            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">
              이번 라운드 기록 ({roundResults.length}회 시도)
            </p>
            <div className="space-y-1.5 max-h-[110px] overflow-y-auto">
              {roundResults.map((r, i) => (
                <div key={r.messageId}
                  className={`flex justify-between items-center text-[11px] px-3 py-1.5 rounded-xl border ${
                    r.physics.success ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                  }`}>
                  <span className="font-bold w-10">#{i + 1}</span>
                  <span className="font-mono flex-1 text-center">{r.physics.dtMs.toFixed(1)} ms</span>
                  <span className="font-mono w-14 text-right">{r.physics.force.toFixed(1)} N</span>
                  <span className="w-6 text-right">{r.physics.success ? '✓' : '✗'}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 핵심 공식 */}
        <div className="bg-slate-800 rounded-2xl p-4 border border-slate-700 mt-auto">
          <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-2">핵심 공식</p>
          <div className="font-mono text-sm space-y-1">
            <p className="text-slate-300"><span className="text-indigo-400">J</span> = m·√(2gh)</p>
            <p className="text-slate-300"><span className="text-rose-400">F</span> = <span className="text-indigo-400">J</span> ÷ <span className="text-emerald-400">Δt</span></p>
            <div className="border-t border-slate-700 pt-2 mt-1.5 text-[11px] text-slate-500 space-y-0.5">
              <p>현재 라운드: J = {roundPhy.J.toFixed(3)} N·s</p>
              <p>안전 조건: Δt ≥ {(roundPhy.minDt * 1000).toFixed(1)} ms</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
