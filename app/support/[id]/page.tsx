'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { getInquiryDetail, createInquiryComment } from '@/lib/api';

export default function SupportDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<string | null>(null); // 유저 역할 상태 추가
  const [inquiry, setInquiry] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // 비밀번호 확인용 상태
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [inputPassword, setInputPassword] = useState('');
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    const checkUserAndLoad = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setUser(session.user);
        // 현재 접속한 유저의 역할(teacher 여부) 가져오기
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
        setUserRole(profile?.role || null);
        loadDetail(session.user.id, profile?.role);
      } else {
        loadDetail();
      }
    };
    checkUserAndLoad();
  }, [id]);

  const loadDetail = async (userId?: string, role?: string) => {
    setLoading(true);
    try {
      const { data, comments } = await getInquiryDetail(id as string);
      setInquiry(data);
      setComments(comments);

      // 권한 체크 로직 수정 (관리자면 비공개글도 바로 통과)
      if (!data.is_private) {
        setIsAuthorized(true); // 공개글은 통과
      } else if (role === 'teacher') {
        setIsAuthorized(true); // 관리자(선생님)면 통과
      } else if (userId && data.user_id === userId) {
        setIsAuthorized(true); // 본인 글이면 통과
      } else {
        setIsAuthorized(false); // 그 외엔 비밀번호 확인 필요
      }
    } catch (err) {
      alert('데이터를 가져오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordCheck = () => {
    if (inquiry.password === inputPassword) {
      setIsAuthorized(true);
    } else {
      alert('비밀번호가 일치하지 않습니다.');
    }
  };

  const handlePostComment = async () => {
    if (!newComment.trim()) return;

    try {
      const isAdminSide = userRole === 'teacher'; // 선생님이나 관리자면 true

      // 1. 답변/재질문 등록 (API 호출)
      const added = await createInquiryComment({
        inquiry_id: id as string,
        user_id: user.id,
        content: newComment,
        is_admin: isAdminSide, 
      });

      // 2. 선생님이 답변한 거라면 문의글 상태를 'answered'로 자동 업데이트
      if (isAdminSide) {
        await supabase.from('inquiries').update({ status: 'answered' }).eq('id', id);
      }

      setComments([...comments, added]);
      setNewComment('');
      alert(isAdminSide ? '답변이 등록되었습니다!' : '재질문이 등록되었습니다!');
    } catch (err) {
      console.error(err);
      alert('등록 중 오류가 발생했습니다.');
    }
  };

  if (loading) return <div className="pt-32 text-center font-bold">로딩 중...</div>;

  // 비밀번호 입력창 화면
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-gray-50 pt-32 px-6 flex flex-col items-center">
        <div className="max-w-sm w-full bg-white p-8 rounded-[30px] shadow-xl text-center border border-gray-100">
          <span className="text-4xl mb-4 block">🔒</span>
          <h2 className="text-xl font-black mb-2 text-sci-dark">비밀글입니다.</h2>
          <p className="text-xs text-gray-400 mb-6 font-bold uppercase tracking-widest">Enter Password to access</p>
          <input 
            type="password" 
            maxLength={4}
            className="w-full p-4 bg-gray-50 rounded-2xl mb-4 text-center tracking-[1em] font-black outline-none border-2 border-transparent focus:border-sci-blue transition-all"
            value={inputPassword}
            onChange={(e) => setInputPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handlePasswordCheck()}
          />
          <button 
            onClick={handlePasswordCheck}
            className="w-full bg-[#111827] text-white py-4 rounded-2xl font-black transition-all active:scale-95 shadow-lg"
          >
            확인
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-6">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* 질문 본문 */}
        <div className="bg-white p-10 rounded-[40px] shadow-sm border border-gray-100 relative overflow-hidden">
          <div className="flex justify-between items-start mb-6">
            <span className="px-3 py-1 bg-gray-100 text-[10px] font-black rounded-md uppercase text-gray-400 tracking-tighter">Original Question</span>
            <span className="text-xs text-gray-300 font-bold">{new Date(inquiry.created_at).toLocaleDateString()}</span>
          </div>
          <h1 className="text-2xl font-black mb-6 text-sci-dark">{inquiry.title}</h1>
          <p className="text-gray-600 leading-relaxed whitespace-pre-wrap font-medium">{inquiry.content}</p>
        </div>

        {/* 답변 및 재질문 리스트 (채팅 형태) */}
        <div className="space-y-6 px-2">
          {comments.map((comment) => (
            <div key={comment.id} className={`flex ${comment.is_admin ? 'justify-start' : 'justify-end'}`}>
              <div className={`max-w-[85%] p-6 rounded-[30px] shadow-sm ${comment.is_admin ? 'bg-sci-blue text-white rounded-tl-none' : 'bg-[#111827] text-white rounded-tr-none'}`}>
                <p className="text-[10px] font-black mb-2 uppercase opacity-60 tracking-widest">
                  {comment.is_admin ? 'Admin Response' : 'My Follow-up'}
                </p>
                <p className="text-sm font-bold leading-relaxed">{comment.content}</p>
              </div>
            </div>
          ))}
        </div>

        {/* 입력창: 로그인 유저(본인)거나 관리자(선생님)일 때만 노출 */}
        {user && (inquiry.user_id === user.id || userRole === 'teacher') && (
          <div className={`mt-10 p-4 rounded-[35px] border-2 flex gap-4 shadow-xl transition-all ${userRole === 'teacher' ? 'bg-blue-50 border-sci-blue' : 'bg-white border-gray-100'}`}>
            <input 
              type="text" 
              placeholder={userRole === 'teacher' ? "관리자 답변을 입력하세요..." : "추가 질문이 있으신가요?"}
              className="flex-1 bg-transparent outline-none px-6 font-bold text-sm text-sci-dark"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handlePostComment()}
            />
            <button 
              onClick={handlePostComment}
              className={`px-8 py-4 rounded-[25px] font-black text-xs tracking-widest transition-all active:scale-95 shadow-md ${userRole === 'teacher' ? 'bg-sci-blue text-white hover:brightness-110' : 'bg-black text-white hover:bg-gray-800'}`}
            >
              {userRole === 'teacher' ? 'REPLY' : 'SEND'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}