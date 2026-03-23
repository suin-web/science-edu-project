//AI api new 생성 및 연결 필요 + UI 통합 필요

'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

// 물리 상수 설정
const PHYSICS = { m: 0.05, g: 9.8, h: 2.0, f_limit: 30 };
const impulse = PHYSICS.m * Math.sqrt(2 * PHYSICS.g * PHYSICS.h); // 고정된 충격량 (면적)

export default function PhysicsSimulator() {
  const [simData, setSimData] = useState<any>(null);
  const { messages, sendMessage, status } = useChat({ 
    transport: new DefaultChatTransport({
      api: '/api/chat',
    }),
  });

  // AI로부터 재료를 받으면 JS 엔진이 물리 계산 수행
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (last?.role === 'assistant' && status === 'ready') {
      const objPart = last.parts.find((p: any) => p.type === 'object');
      if (objPart && (objPart as any).object) {
        const obj = (objPart as any).object;

        let dt = 0.008; // 기본 맨바닥 시간
        obj.selectedMaterials.forEach((m: string) => {
          if (m.includes('sponge')) dt += 0.06;
          if (m.includes('cotton')) dt += 0.09;
          if (m.includes('bubble')) dt += 0.04;
          if (m.includes('straw')) dt += 0.02;
        });

        const force = (2 * impulse) / dt; // 삼각형 면적 공식 기반 최대 힘
        setSimData({ ...obj, dt, force, success: force < PHYSICS.f_limit });
      }
    }
  }, [messages, status]);

  // 그래프 데이터 생성 (면적 보존 시각화)
  const getGraphData = (targetDt: number, targetForce: number) => {
    return Array.from({ length: 80 }, (_, i) => {
      const t = (i * 0.5) / 80;
      const baseF = 95 * Math.exp(-Math.pow(t - 0.008, 2) / Math.pow(0.004, 2)); // 맨바닥 (Ghost)
      const currentF = targetForce * Math.exp(-Math.pow(t - targetDt, 2) / Math.pow(targetDt / 2, 2));
      return { time: t.toFixed(3), baseForce: baseF, currentForce: currentF };
    });
  };

  return (
    <div className="flex flex-col md:flex-row gap-8 p-6 bg-white rounded-3xl shadow-xl">
      {/* 왼쪽: 채팅 및 멘토 피드백 */}
      <div className="flex-1 space-y-4">
        <div className="h-[400px] overflow-y-auto border-b p-4 space-y-4">
          {messages.map(m => (
            <div key={m.id} className={`p-3 rounded-lg ${m.role === 'user' ? 'bg-blue-100 ml-auto' : 'bg-gray-100'}`}>
              {m.role === 'user' ? (m.parts[0] as any).text : (simData?.explanation || "분석 중...")}
            </div>
          ))}
        </div>
        <form onSubmit={(e: any) => { e.preventDefault(); sendMessage({ text: e.target.input.value }); e.target.input.value = ''; }} className="flex gap-2">
          <input name="input" className="flex-1 border p-3 rounded-xl" placeholder="실험 설계를 입력하세요..." />
          <button className="bg-blue-600 text-white px-6 rounded-xl font-bold">실행</button>
        </form>
      </div>

      {/* 오른쪽: 동적 물리 그래프 (면적 일정 원칙 시각화) */}
      <div className="w-full md:w-[500px] space-y-6">
        <div className="h-[300px] bg-slate-50 rounded-2xl p-4">
          <h4 className="text-center text-xs font-bold text-gray-400 mb-4 uppercase">Force-Time Graph (Constant Area)</h4>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={getGraphData(simData?.dt || 0.008, simData?.force || 80)}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="time" hide />
              <YAxis domain={[0, 100]} hide />
              <Tooltip />
              <ReferenceLine y={PHYSICS.f_limit} stroke="red" strokeDasharray="3 3" label="파손 한계" />
              {/* Ghost Graph (맨바닥 흔적) */}
              <Area type="monotone" dataKey="baseForce" stroke="#cbd5e1" fill="#f1f5f9" strokeWidth={1} />
              {/* Dynamic Graph (현재 설계) */}
              <Area type="monotone" dataKey="currentForce" stroke={simData?.success ? "#10b981" : "#ef4444"} fill={simData?.success ? "#d1fae5" : "#fee2e2"} strokeWidth={4} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        {simData && (
          <div className={`p-6 rounded-2xl border-4 text-center ${simData.success ? 'bg-green-50' : 'bg-red-50'}`}>
            <h3 className="text-2xl font-black">{simData.success ? "성공!" : "실패!" }</h3>
            <p className="text-sm mt-2 italic">"{simData.scaffolding}"</p>
          </div>
        )}
      </div>
    </div>
  );
}