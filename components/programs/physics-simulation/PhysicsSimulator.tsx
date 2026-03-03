'use client';

import { useChat, type UIMessage } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useState, useEffect, useRef } from 'react';
import { CheckCircle2, XCircle, Zap, Info } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';

interface SimulationData {
  explanation: string;
  dt: number;
  force: number;
  success: boolean;
  scaffolding: string;
}

export default function PhysicsSimulator() {
  const [myInput, setMyInput] = useState('');
  const [simData, setSimData] = useState<SimulationData | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: '/api/chat' }),
  });

  const isWorking = status === 'streaming' || status === 'submitted';

  // [개선] 데이터 수신 로직: status가 ready가 아니어도 데이터가 오면 즉시 파싱합니다.
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.role === 'assistant') {
      const objectPart = lastMessage.parts.find((p: any) => p.type === 'object' && p.object);
      if (objectPart) {
        const data = (objectPart as any).object as SimulationData;
        setSimData(data);
        
        // 답변이 완전히 끝났을 때 애니메이션 트리거
        if (status === 'ready' && !isAnimating && !showResult) {
          setIsAnimating(true);
        }
      }
    }
  }, [messages, status]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const renderMessageContent = (m: UIMessage) => {
    if (m.role === 'user') return (m.parts.find(p => p.type === 'text') as any)?.text || "";
    const objectPart = m.parts.find((p: any) => p.type === 'object' && p.object);
    // 스트리밍 중인 텍스트가 있다면 바로 보여줍니다.
    return (objectPart as any)?.object?.explanation || "분석 데이터를 생성하고 있습니다...";
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myInput.trim() || isWorking) return;
    setSimData(null);
    setShowResult(false);
    setIsAnimating(false);
    await sendMessage({ text: myInput });
    setMyInput('');
  };

  const generateGraphData = () => {
    if (!simData || !simData.dt) return [];
    const { dt, force } = simData;
    const points = [];
    for (let i = 0; i <= 25; i++) {
      const t = (i * (dt * 2)) / 25;
      const f = force * Math.exp(-Math.pow(t - dt, 2) / Math.pow(dt / 2, 2));
      points.push({ time: t.toFixed(3), force: parseFloat(f.toFixed(2)) });
    }
    return points;
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 p-4 max-w-7xl mx-auto h-[900px] bg-slate-50 text-slate-900">
      <div className="flex-1 flex flex-col border border-slate-200 rounded-[2.5rem] bg-white shadow-2xl overflow-hidden">
        <div className="bg-indigo-600 p-6 text-white flex items-center justify-between">
          <div className="flex items-center gap-3"><Zap size={20} className="text-yellow-300 fill-yellow-300" /><h2 className="font-bold text-lg">SCIIT 실험실</h2></div>
          <div className="text-[10px] font-black bg-white/20 px-3 py-1 rounded-full uppercase">{status}</div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-6">
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in`}>
              <div className={`max-w-[85%] p-5 rounded-3xl text-sm leading-relaxed ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white border text-slate-700 rounded-tl-none'}`}>
                {renderMessageContent(m)}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSend} className="p-6 border-t bg-white flex gap-4">
          <input className="flex-1 p-4 bg-slate-50 border rounded-2xl outline-none" value={myInput} onChange={(e) => setMyInput(e.target.value)} placeholder="실험 장치를 설명하세요..." />
          <button type="submit" disabled={isWorking} className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-bold">{isWorking ? '계산 중' : '실행'}</button>
        </form>
      </div>

      <div className="w-full lg:w-[460px] flex flex-col gap-6">
        <div className="h-[320px] bg-slate-900 rounded-[3rem] relative overflow-hidden shadow-2xl border-4 border-slate-800">
          <AnimatePresence>
            {isAnimating && (
              <motion.div initial={{ y: -60 }} animate={{ y: 220 }} transition={{ duration: 1.5, ease: "easeIn" }}
                onAnimationComplete={() => { setIsAnimating(false); setShowResult(true); }}
                className="absolute left-1/2 -translate-x-1/2 text-6xl">🥚</motion.div>
            )}
            {showResult && (
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1.2 }} className="absolute bottom-12 left-1/2 -translate-x-1/2 text-7xl">
                {simData?.success ? "✨" : "💥"}
              </motion.div>
            )}
          </AnimatePresence>
          <div className="absolute bottom-0 w-full h-6 bg-slate-800"></div>
        </div>

        {/* [개선] 결과가 없어도 그래프 컨테이너는 미리 보여줍니다. */}
        <div className="flex-1 space-y-6 overflow-y-auto">
          {showResult && simData && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={`p-8 rounded-[2rem] border-4 text-center ${simData.success ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
              <h3 className={`text-3xl font-black mb-4 ${simData.success ? 'text-emerald-700' : 'text-rose-700'}`}>{simData.success ? 'SUCCESS' : 'FAILED'}</h3>
              <div className="text-xs text-slate-500 italic mb-6">"{simData.scaffolding}"</div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-2xl shadow-sm"><p className="text-[10px] text-slate-400 font-bold">TIME</p><p className="text-xl font-black text-indigo-600">{simData.dt}s</p></div>
                <div className="bg-white p-4 rounded-2xl shadow-sm"><p className="text-[10px] text-slate-400 font-bold">FORCE</p><p className="text-xl font-black text-orange-500">{simData.force}N</p></div>
              </div>
            </motion.div>
          )}

          <div className="bg-white border border-slate-100 rounded-[2.5rem] shadow-xl p-8 h-[280px]">
            <h4 className="text-[10px] font-black text-slate-400 uppercase mb-4 text-center tracking-widest">Impulse Graph Analysis</h4>
            <div className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={generateGraphData()}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="time" hide />
                  <YAxis fontSize={10} axisLine={false} tickLine={false} />
                  <Area type="monotone" dataKey="force" stroke={simData?.success ? "#10b981" : "#f43f5e"} fill={simData?.success ? "#d1fae5" : "#fee2e2"} strokeWidth={4} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}