//물리 법칙 구현

'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useState, useEffect, useRef } from 'react';
import { Zap, RotateCcw, Info, Activity, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Label } from 'recharts';

// 물리 상수 설정
const PHYSICS = { m: 0.05, g: 9.8, h: 2.0, f_limit: 30 };
const impulse = PHYSICS.m * Math.sqrt(2 * PHYSICS.g * PHYSICS.h); // 고정된 충격량 (면적)

export default function PhysicsSimulator() {
  const [simData, setSimData] = useState<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { messages, sendMessage, status } = useChat();

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  const isWorking = status === 'streaming' || status === 'submitted';

  //자동 스크롤
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  // AI로부터 재료를 받으면 JS 엔진이 물리 계산 수행
  useEffect(() => {
  const last = messages[messages.length - 1];
  if (last?.role === 'assistant' && status === 'ready') {
    const obj = (last.parts.find((p: any) => p.type === 'object') as any)?.object;
    if (obj) {
      let dt = 0.008; // 기본 맨바닥 시간

      // 1. 바닥 재료에 의한 시간 추가
      obj.floorMaterials?.forEach((m: string) => {
        if (m.includes('sponge')) dt += 0.05;
        if (m.includes('cotton')) dt += 0.07;
      });

      // 2. 계란 포장에 의한 시간 추가 (새로 추가된 로직)
      obj.eggWrappings?.forEach((m: string) => {
        if (m.includes('bubble')) dt += 0.04; // 뽁뽁이로 감싸기
        if (m.includes('straw')) dt += 0.03;  // 빨대 구조물 만들기
      });

      const force = (2 * impulse) / dt;
      setSimData({ ...obj, dt, force, success: force < PHYSICS.f_limit });
    }
  }
}, [messages, status]);

  // 그래프 데이터 생성 (면적 보존 시각화)
  const getGraphData = (targetDt: number, targetForce: number) => {
    return Array.from({ length: 80 }, (_, i) => {
      const t = (i * 0.1) / 80;
      const baseF = 95 * Math.exp(-Math.pow(t - 0.008, 2) / Math.pow(0.004, 2)); // 맨바닥 (Ghost)
      const currentF = targetForce * Math.exp(-Math.pow(t - targetDt, 2) / Math.pow(targetDt / 2, 2));
      return { time: t.toFixed(3), baseForce: baseF, currentForce: currentF };
    });
  };

  return (
    <div className="w-full flex flex-col lg:flex-row bg-white rounded-[40px] shadow-[0_20px_50px_rgba(0,0,0,0.08)] overflow-hidden border border-slate-100 mx-auto">
      
      {/* [왼쪽 영역] 실험 조작 및 대화 (Light Theme) */}
      <div className="flex-1 flex flex-col bg-white border-r border-slate-50 min-h-[750px]">
        {/* 상단 헤더 */}
        <div className="p-8 border-b border-slate-50">
          <div className="flex justify-between items-center mb-6">
            <div>
              <span className="text-indigo-600 font-black text-xs tracking-widest uppercase mb-1 block">충격량이 같을 때 충돌 힘을 줄여라</span>
              <h2 className="text-3xl font-black text-slate-800 leading-tight">달걀 실험 시뮬레이터</h2>
            </div>
            <button 
              onClick={() => window.location.reload()}
              className="p-3 bg-slate-50 text-slate-400 rounded-2xl hover:bg-slate-100 hover:text-indigo-600 transition-all shadow-sm"
            >
              <RotateCcw size={20} />
            </button>
          </div>
          <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100 flex items-start gap-3">
            <Info size={18} className="text-indigo-500 mt-0.5" />
            <p className="text-xs text-indigo-700 leading-relaxed font-medium">
              낙하 높이는 <strong>2.0m</strong>로 고정되어 있습니다. 달걀을 지킬 방법을 제안하여 실험을 시작하세요.
            </p>
          </div>
        </div>

        {/* 채팅 영역 */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-6 bg-slate-50/30">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-slate-300 opacity-60">
              <Zap size={48} className="mb-4" />
              <p className="font-bold text-sm">실험 설계를 기다리고 있습니다.</p>
            </div>
          )}
          {messages.map(m => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] p-5 rounded-[24px] text-sm leading-relaxed shadow-sm border ${
                m.role === 'user' 
                  ? 'bg-indigo-600 text-white border-indigo-500 rounded-tr-none' 
                  : 'bg-white text-slate-700 border-slate-200 rounded-tl-none'
              }`}>
                {m.role === 'user' 
                  ? (m.parts.find(p => p.type === 'text') as any)?.text 
                  : (simData?.explanation || "분석 중...")}
              </div>
            </div>
          ))}
        </div>

        {/* 입력창 */}
        <form onSubmit={(e: any) => { e.preventDefault(); sendMessage({ text: e.target.input.value }); e.target.input.value = ''; }} className="p-8 bg-white border-t border-slate-50 flex gap-4">
          <input 
            name="input" 
            autoComplete="off"
            className="flex-1 p-5 bg-slate-50 border-2 border-slate-100 rounded-[20px] outline-none focus:border-indigo-500 focus:bg-white transition-all text-sm font-medium" 
            placeholder="예: 바닥에 스펀지를 10cm깔고, 달걀을 솜으로 감싸줘" 
          />
          <button disabled={isWorking} className="bg-indigo-600 text-white px-10 rounded-[20px] font-black text-sm shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95 disabled:bg-slate-300">
            {isWorking ? '분석 중' : '실행'}
          </button>
        </form>
      </div>

      {/* [오른쪽 영역] 분석 대시보드 (Dark Theme) */}
      <div className="w-full lg:w-[500px] bg-slate-800 flex flex-col p-10 text-white z-20 shadow-[-10px_0_40px_rgba(0,0,0,0.1)]">
        <div className="flex-1 flex flex-col">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 bg-indigo-500/20 rounded-xl">
              <Activity size={20} className="text-indigo-300" />
            </div>
            <h3 className="text-xl font-bold tracking-tight text-white">실시간 데이터 분석</h3>
          </div>

          {/* 메인 그래프 영역 */}
          <div className="bg-slate-700/50 rounded-[35px] p-8 border border-slate-600 shadow-inner mb-8 flex-1 flex flex-col min-h-[380px]">
            <div className="flex justify-between items-center mb-6 px-2">
              <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-300">힘-충돌 시간 그래프</h4>
              <div className="flex gap-4">
                <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-slate-500"></span><span className="text-[11px] text-slate-400">맨바닥</span></div>
                <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-indigo-400"></span><span className="text-[11px] text-slate-400">현재 설계</span></div>
              </div>
            </div>
            
            <div className="flex-1 w-full min-h-[350px] h-[350px] transition-all duration-500 relative">
              {isMounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart 
                    data={getGraphData(simData?.dt || 0.008, simData?.force || 95)} 
                    margin={{ top: 20, right: 20, left: -13, bottom: -5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#475569" />

                    <XAxis 
                      dataKey="time"  
                      type="number"
                      hide={false}
                      tick={false} 
                      axisLine={{ stroke: '#64748b', strokeWidth: 2 }}
                      domain={[0, 0.1]} // 시간 도메인 확보
                    >
                      <Label 
                        value="시간 (s)" 
                        position="right" 
                        dx={-40}
                        dy={3} 
                        fill="#e2e8f0" // slate-300 상당
                        fontSize={12} 
                        fontWeight="bold" 
                      />
                    </XAxis>

                    <YAxis 
                      domain={[0, 110]} 
                      hide={false}
                      tick={false} 
                      axisLine={{ stroke: '#64748b', strokeWidth: 2 }}
                    >
                      <Label 
                        value="힘 (N)" 
                        position="top"
                        dy={15}
                        dx={0}
                        fill="#e2e8f0"
                        fontSize={12} 
                        fontWeight="bold"
                      />
                    </YAxis>

                    <Area type="monotone" dataKey="baseForce" stroke="#475569" fill="#334155" isAnimationActive={false} />
                    <Area type="monotone" dataKey="currentForce" stroke={simData?.success ? "#10b981" : "#f43f5e"} fill={simData?.success ? "#10b98111" : "#f43f5e11"} strokeWidth={4} />

                    <Tooltip content={({ active, payload }) => {
                      if (active && payload && payload.length) return (
                        <div className="bg-slate-700 border border-slate-600 p-3 rounded-xl shadow-2xl">
                          <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Impact Force</p>
                          <p className="text-xl font-bold text-white">{payload[1]?.value?.toFixed(1)} N</p>
                        </div>
                      ); return null;
                    }} />

                    <ReferenceLine y={PHYSICS.f_limit} stroke="#ef4444" strokeDasharray="5 5" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* 결과 카드 섹션 */}
          <div className="space-y-6">
            {simData ? (
              <div className={`p-8 rounded-[30px] border-4 animate-in fade-in slide-in-from-bottom-6 duration-500 ${
                simData.success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
              }`}>
                {/* 1. 상태 헤더 */}
                <div className="flex items-center gap-3 mb-4">
                  {simData.success ? <CheckCircle2 size={24} /> : <ShieldAlert size={24} />}
                  <h4 className="text-2xl font-black uppercase tracking-tighter">
                    {simData.success ? '실험 성공: 안전 착지' : '실험 실패: 달걀 파손'}
                  </h4>
                </div>

                {/* 2. AI 피드백 메시지 */}
                <div className="p-5 bg-black/20 rounded-2xl mb-6">
                  <p className="text-sm leading-relaxed text-slate-300 italic font-medium">"{simData.scaffolding}"</p>
                </div>

                {/* 3. 🛠️ 추가된 부분: 설계 분석 (포장 vs 바닥) */}
                <div className="flex flex-col gap-2 mb-6 px-1">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-black text-slate-500 uppercase w-16">📦 계란 포장</span>
                    <div className="flex flex-wrap gap-1">
                      {simData.eggWrappings?.length > 0 ? (
                        simData.eggWrappings.map((w: string) => (
                          <span key={w} className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-md text-[10px] font-bold">
                            {w}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] text-slate-600 italic">감싸지 않음</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-black text-slate-500 uppercase w-16">🏢 바닥 설치</span>
                    <div className="flex flex-wrap gap-1">
                      {simData.floorMaterials?.length > 0 ? (
                        simData.floorMaterials.map((f: string) => (
                          <span key={f} className="px-2 py-0.5 bg-slate-500/20 text-slate-300 border border-slate-500/30 rounded-md text-[10px] font-bold">
                            {f}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] text-slate-600 italic">맨바닥</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* 4. 물리 수치 데이터 */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-black/20 p-4 rounded-2xl">
                    <span className="text-[10px] font-black text-slate-500 uppercase block mb-1">Impact Time</span>
                    <span className="text-xl font-mono font-bold text-white">{simData.dt.toFixed(3)}s</span>
                  </div>
                  <div className="bg-black/20 p-4 rounded-2xl">
                    <span className="text-[10px] font-black text-slate-500 uppercase block mb-1">Peak Force</span>
                    <span className="text-xl font-mono font-bold text-white">{simData.force.toFixed(1)}N</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-10 border-4 border-dashed border-slate-800 rounded-[30px] text-center flex flex-col items-center justify-center">
                <p className="text-slate-500 font-bold text-sm leading-relaxed break-keep">
                  실행 버튼을 눌러 설계된 장치의<br />물리적 수치를 확인하세요.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}