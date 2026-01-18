'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { MessageCircle, Send, ArrowLeft, Lock, Unlock, HelpCircle } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function StudentQnA() {
  const { id } = useParams();
  const router = useRouter();
  const [questions, setQuestions] = useState<any[]>([]);
  const [newQuestion, setNewQuestion] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);

  useEffect(() => { fetchQuestions(); }, [id]);

  const fetchQuestions = async () => {
    const { data } = await supabase
      .from('class_qna')
      .select('*, profiles(full_name)')
      .eq('classroom_id', id)
      .order('created_at', { ascending: false });
    if (data) setQuestions(data);
  };

  const askQuestion = async () => {
    if (!newQuestion) return;
    const { data: { session } } = await supabase.auth.getSession();
    await supabase.from('class_qna').insert([{ 
      classroom_id: id, 
      student_id: session?.user.id,
      content: newQuestion,
      is_private: isPrivate 
    }]);
    setNewQuestion('');
    fetchQuestions();
  };

  return (
    <div className="min-h-screen bg-white pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-10 transition-all">
          <ArrowLeft size={18} /> 학급 홈으로
        </button>
        
        <div className="flex justify-between items-end mb-12">
          <div>
            <h1 className="text-4xl font-black tracking-tighter italic uppercase mb-2">Q&A Space</h1>
            <p className="text-gray-400 font-bold">궁금한 점은 언제든 선생님께 질문하세요.</p>
          </div>
          <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-[20px]">
            <button onClick={() => setIsPrivate(false)} className={`px-6 py-3 rounded-xl font-black text-[10px] tracking-widest ${!isPrivate ? 'bg-white shadow-sm' : 'text-gray-300'}`}>PUBLIC</button>
            <button onClick={() => setIsPrivate(true)} className={`px-6 py-3 rounded-xl font-black text-[10px] tracking-widest ${isPrivate ? 'bg-black text-white' : 'text-gray-300'}`}>PRIVATE</button>
          </div>
        </div>

        <div className="relative mb-20 group">
          <input 
            type="text" 
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            placeholder={isPrivate ? "선생님께만 보이는 비밀 질문을 남기세요." : "무엇이든 물어보세요!"}
            className="w-full p-10 bg-gray-50 rounded-[45px] border-none focus:ring-4 focus:ring-black/5 font-bold text-xl pr-24 transition-all"
          />
          <button onClick={askQuestion} className="absolute right-6 top-6 w-16 h-16 bg-black text-white rounded-full flex items-center justify-center hover:bg-sci-blue hover:scale-105 transition-all shadow-xl">
            <Send size={24} />
          </button>
        </div>

        <div className="space-y-12">
          {questions.length > 0 ? questions.map((q) => (
            <div key={q.id} className="group border-b border-gray-50 pb-12 last:border-none">
              <div className="flex items-center gap-4 mb-4">
                <div className={`px-3 py-1 rounded-lg font-black text-[9px] uppercase tracking-widest flex items-center gap-1 ${q.is_private ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-400'}`}>
                  {q.is_private ? <Lock size={10} /> : <Unlock size={10} />}
                  {q.is_private ? 'Private' : 'Public'}
                </div>
                <span className="font-black text-sm text-gray-800">{q.profiles?.full_name} 학생</span>
              </div>
              <p className="text-2xl font-black mb-6 leading-snug">{q.is_private ? '비밀 질문입니다.' : q.content}</p>
              
              {q.answer ? (
                <div className="bg-sci-blue/5 p-8 rounded-[35px] border border-sci-blue/10 ml-6">
                  <p className="text-sci-blue font-black text-[10px] uppercase tracking-widest mb-3 flex items-center gap-2">
                    <HelpCircle size={14} /> Teacher's Feedback
                  </p>
                  <p className="font-bold text-gray-700 text-lg leading-relaxed">{q.answer}</p>
                </div>
              ) : (
                <p className="text-sm text-gray-300 font-bold ml-6 uppercase tracking-widest animate-pulse">Waiting for Feedback...</p>
              )}
            </div>
          )) : (
            <div className="py-20 text-center text-gray-200 font-black uppercase border-2 border-dashed border-gray-50 rounded-[45px]">No Questions Yet</div>
          )}
        </div>
      </div>
    </div>
  );
}