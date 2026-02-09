'use client';

import { useChat, type UIMessage } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useState, useEffect, useRef } from 'react';
import { CheckCircle2, XCircle, Zap, Info } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function PhysicsSimulator() {
  const [myInput, setMyInput] = useState('');
  const [simData, setSimData] = useState<{ dt: number; force: number; success: boolean } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  /**
   * 1. useChat 설정 (v6 Transport 아키텍처 반영)
   */
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
    }),
  });

  const isWorking = status === 'streaming' || status === 'submitted';

  /**
   * 2. 메시지 텍스트 추출 헬퍼 (v6 parts 배열 대응)
   */
  const getMessageText = (m: UIMessage): string => {
    if (!m.parts) return "";
    return m.parts
      .filter(part => part.type === 'text')
      .map(part => (part as any).text)
      .join('');
  };

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  /**
   * 3. AI 응답 데이터 파싱
   */
  useEffect(() => {
    if (messages.length > 0) {
      const last = messages[messages.length - 1];
      if (last.role === 'assistant') {
        const text = getMessageText(last);
        const jsonMatch = text.match(/```json([\s\S]*?)```/);
        if (jsonMatch) {
          try {
            setSimData(JSON.parse(jsonMatch[1]));
          } catch (e) {
            console.error("데이터 파싱 실패", e);
          }
        }
      }
    }
  }, [messages]);

  /**
   * 4. 전송 핸들러 (v6 sendMessage 규격 적용)
   */
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myInput.trim() || isWorking) return;

    try {
      // sendMessage는 텍스트를 포함한 객체 형식을 선호합니다.
      await sendMessage({ text: myInput });
      setMyInput('');
    } catch (err) {
      console.error("전송 에러:", err);
    }
  };

  const generateGraphData = () => {
    if (!simData) return [];
    const { dt, force } = simData;
    const points = [];
    const maxF = force * 2;
    for (let i = 0; i <= 20; i++) {
      const t = (i * (dt * 1.5)) / 20;
      const f = maxF * Math.exp(-Math.pow(t - dt / 2, 2) / Math.pow(dt / 4, 2));
      points.push({ time: t.toFixed(3), force: parseFloat(f.toFixed(2)) });
    }
    return points;
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 p-4 max-w-6xl mx-auto h-[800px] bg-white text-gray-900">
      {/* 왼쪽: 채팅 영역 */}
      <div className="flex-1 flex flex-col border border-gray-200 rounded-2xl bg-white shadow-xl overflow-hidden">
        <div className="bg-blue-600 p-4 text-white flex items-center gap-2">
          <Zap size={20} />
          <h2 className="font-bold text-lg">SCIIT 물리 실험실 v6</h2>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/50">
          {messages.length === 0 && (
            <div className="text-center py-20 text-gray-400">
              <Info className="mx-auto mb-3 opacity-50" size={48} />
              <p>어떤 설계로 달걀을 보호할까요?</p>
            </div>
          )}
          {messages.map((m) => {
            const text = getMessageText(m).replace(/```json[\s\S]*?```/, '').trim();
            if (!text && m.role === 'assistant') return null;

            return (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-4 rounded-2xl shadow-sm text-sm ${
                  m.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'
                }`}>
                  {text}
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSend} className="p-4 border-t border-gray-100 flex gap-3 bg-white">
          <input
            className="flex-1 p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            value={myInput}
            onChange={(e) => setMyInput(e.target.value)}
            placeholder="실험 계획을 입력하세요..."
          />
          <button 
            type="submit" 
            disabled={isWorking || !myInput.trim()} 
            className={`px-8 py-2 rounded-xl font-bold transition-all ${
              isWorking ? 'bg-gray-300' : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95'
            }`}
          >
            {isWorking ? '분석 중' : '실행'}
          </button>
        </form>
      </div>

      {/* 오른쪽: 결과 리포트 (Recharts 크기 경고 해결) */}
      <div className="w-full lg:w-[380px] flex flex-col gap-6">
        <div className={`p-8 rounded-2xl shadow-xl border-2 text-center transition-all ${
          simData ? (simData.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200') : 'bg-gray-50 border-gray-100'
        }`}>
          {!simData ? <p className="text-gray-400 py-10 font-bold">데이터 대기 중</p> : (
            <>
              {simData.success ? <CheckCircle2 size={80} className="text-green-500 mx-auto mb-4" /> : <XCircle size={80} className="text-red-500 mx-auto mb-4" />}
              <h3 className={`text-2xl font-black ${simData.success ? 'text-green-700' : 'text-red-700'}`}>
                {simData.success ? '실험 성공!' : '실패: 달걀 파손'}
              </h3>
              <div className="grid grid-cols-2 gap-2 mt-4 text-xs font-bold">
                <div className="bg-white p-2 rounded-lg border text-blue-600">시간: {simData.dt}s</div>
                <div className="bg-white p-2 rounded-lg border text-orange-600">충격력: {simData.force}N</div>
              </div>
            </>
          )}
        </div>

        {/* [v6 레이아웃 수정] 그래프 부모 요소에 min-h(최소 높이)를 명시하여 차트 에러 방지 */}
        <div className="flex-1 bg-white border border-gray-100 rounded-2xl shadow-xl p-4 min-h-[350px] flex flex-col">
          <h3 className="text-xs font-bold text-gray-500 mb-4 uppercase text-center">Impulse Graph</h3>
          <div className="flex-1 w-full" style={{ minHeight: '250px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={generateGraphData()}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="time" hide />
                <YAxis fontSize={10} axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="force" stroke={simData?.success ? "#10b981" : "#ef4444"} fill={simData?.success ? "#d1fae5" : "#fee2e2"} strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}