'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { ArrowLeft, MessageCircle, Lock, Unlock, Send } from 'lucide-react';

export default function AdminSupportPage() {
  const router = useRouter();
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    fetchInquiries();
  }, []);

  // 1. inquiries 테이블에서 문의글과 해당 글의 답변(comments)을 함께 가져옴
  const fetchInquiries = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('inquiries')
      .select('*, profiles(full_name), inquiry_comments(*)')
      .order('created_at', { ascending: false });

    if (!error && data) setInquiries(data);
    setLoading(false);
  };

  // 2. 답변 등록 시 inquiry_comments 테이블에 데이터를 insert함
  const handleReply = async (inquiryId: string) => {
    const content = replyText[inquiryId];
    if (!content?.trim()) return alert('답변 내용을 입력해주세요.');

    try {
      // (1) 답변 테이블에 데이터 추가
      const { error: commentError } = await supabase
        .from('inquiry_comments')
        .insert([{
          inquiry_id: inquiryId,
          user_id: (await supabase.auth.getUser()).data.user?.id,
          content: content,
          is_admin: true // 어드민 답변임을 표시
        }]);

      if (commentError) throw commentError;

      // (2) 문의글 상태를 'completed'로 업데이트
      await supabase
        .from('inquiries')
        .update({ status: 'completed' })
        .eq('id', inquiryId);

      alert('답변이 등록되었습니다.');
      setReplyText({ ...replyText, [inquiryId]: '' });
      fetchInquiries(); 
    } catch (err) {
      alert('답변 등록 중 오류가 발생했습니다.');
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-white flex items-center justify-center font-sans">
      <p className="text-xl font-black text-gray-400">문의 내역 로드 중...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-end mb-12">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase mb-3">고객 문의 관리</h1>
            <p className="text-gray-500 font-bold text-lg">학생들의 1:1 문의에 답변을 등록하세요.</p>
          </div>
          <button onClick={() => router.push('/admin/dashboard')} className="flex items-center gap-2 text-base font-black text-gray-400 hover:text-black transition-all pb-1">
            <ArrowLeft size={18} /> 돌아가기
          </button>
        </div>

        <div className="space-y-6">
          {inquiries.length > 0 ? inquiries.map((item) => (
            <div key={item.id} className="bg-white rounded-[40px] p-10 shadow-sm border border-gray-100">
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-3">
                  <span className={`px-4 py-1.5 rounded-full text-sm font-black ${item.status === 'completed' ? 'bg-gray-100 text-gray-400' : 'bg-sci-blue text-white'}`}>
                    {item.status === 'completed' ? '답변 완료' : '답변 대기'}
                  </span>
                  <span className="text-lg font-black text-black">{item.profiles?.full_name} 학생</span>
                  <span className="text-base text-gray-400 font-bold">{new Date(item.created_at).toLocaleDateString()}</span>
                </div>
                {item.is_private ? (
                  <div className="flex items-center gap-1.5 text-gray-400 font-bold text-sm bg-gray-50 px-3 py-1 rounded-lg">
                    <Lock size={14} /> 비밀글
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-sci-blue font-bold text-sm bg-blue-50 px-3 py-1 rounded-lg">
                    <Unlock size={14} /> 공개글
                  </div>
                )}
              </div>

              <div className="mb-8">
                <h3 className="text-2xl font-black mb-3">{item.title}</h3>
                <p className="text-lg text-gray-600 font-bold leading-relaxed whitespace-pre-wrap">{item.content}</p>
              </div>

              <div className="pt-8 border-t border-gray-50">
                {/* 3. inquiry_comments에 데이터가 있으면 답변으로 표시함 */}
                {item.inquiry_comments && item.inquiry_comments.length > 0 ? (
                  <div className="space-y-4">
                    {item.inquiry_comments.map((comment: any) => (
                      <div key={comment.id} className="bg-gray-50 p-8 rounded-[30px]">
                        <div className="flex items-center gap-2 mb-3 text-sci-blue">
                          <MessageCircle size={20} />
                          <span className="font-black text-lg">등록된 답변</span>
                        </div>
                        <p className="text-lg text-gray-700 font-bold">{comment.content}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    <textarea 
                      placeholder="이곳에 답변 내용을 입력하세요..."
                      value={replyText[item.id] || ''}
                      onChange={(e) => setReplyText({ ...replyText, [item.id]: e.target.value })}
                      className="w-full p-6 bg-gray-50 rounded-[30px] font-bold text-lg outline-none border-2 border-transparent focus:border-sci-blue transition-all resize-none"
                      rows={3}
                    />
                    <button 
                      onClick={() => handleReply(item.id)}
                      className="self-end flex items-center gap-2 bg-black text-white px-8 py-4 rounded-2xl font-black text-lg hover:bg-gray-800 transition-all active:scale-95 shadow-lg"
                    >
                      <Send size={18} /> 답변 등록하기
                    </button>
                  </div>
                )}
              </div>
            </div>
          )) : (
            <div className="text-center py-32 bg-white rounded-[45px] border-2 border-dashed border-gray-100">
              <p className="text-xl font-bold text-gray-300">접수된 문의 내역이 없습니다.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}