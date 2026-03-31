'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { getInquiryDetail, createInquiryComment } from '@/lib/api';
import { Edit3, Trash2, Check, X } from 'lucide-react'; // 💡 아이콘 추가

const maskId = (nameOrEmail?: string) => {
  if (!nameOrEmail) return '비회원';
  if (nameOrEmail.includes('@')) {
    const [id, domain] = nameOrEmail.split('@');
    return id.slice(0, 3) + '***@' + domain;
  }
  if (nameOrEmail.length <= 2) return nameOrEmail.charAt(0) + '*';
  return nameOrEmail.charAt(0) + '*' + nameOrEmail.slice(-1);
};

export default function SupportDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [inquiry, setInquiry] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [isAuthorized, setIsAuthorized] = useState(false);
  const [inputPassword, setInputPassword] = useState('');
  const [newComment, setNewComment] = useState('');

  // 💡 [수정/삭제 권한용] 현재 뷰어가 '비밀번호를 직접 치고 들어왔는지' 확인하는 상태
  const [isPasswordVerified, setIsPasswordVerified] = useState(false);

  // 💡 [수정 모드용] 상태 추가
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  useEffect(() => {
    const checkUserAndLoad = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setUser(session.user);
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
      setEditTitle(data.title);
      setEditContent(data.content);

      if (!data.is_private) {
        setIsAuthorized(true); 
      } else if (role === 'admin') {
        setIsAuthorized(true); 
      } else if (data.user_id && data.user_id === userId) {
        setIsAuthorized(true); 
      } else if (!data.user_id) {
        setIsAuthorized(false); 
      } else {
        setIsAuthorized(false); 
      }
    } catch (err) {
      alert('데이터를 가져오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordCheck = () => {
    if (inquiry.password && inquiry.password === inputPassword) {
      setIsAuthorized(true);
      setIsPasswordVerified(true); // 💡 비밀번호 쳐서 통과했음을 기억!
    } else {
      alert('비밀번호가 일치하지 않습니다.');
    }
  };

  const handlePostComment = async () => {
    if (!newComment.trim()) return;
    try {
      const isAdminSide = userRole === 'admin';

      const added = await createInquiryComment({
        inquiry_id: id as string,
        user_id: user?.id || null, 
        content: newComment,
        is_admin: isAdminSide, 
      });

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

  // 💡 [추가] 삭제 처리
  const handleDelete = async () => {
    if (!confirm('이 문의글을 정말 삭제하시겠습니까? (답변도 모두 삭제됩니다)')) return;
    try {
      await supabase.from('inquiries').delete().eq('id', id);
      alert('삭제되었습니다.');
      router.push('/support');
    } catch (err) {
      alert('삭제 중 오류가 발생했습니다.');
    }
  };

  // 💡 [추가] 수정 완료 처리
  const handleEditSubmit = async () => {
    if (!editTitle.trim() || !editContent.trim()) return alert('제목과 내용을 모두 입력해주세요.');
    try {
      await supabase.from('inquiries').update({ title: editTitle, content: editContent }).eq('id', id);
      setInquiry({ ...inquiry, title: editTitle, content: editContent });
      setIsEditing(false);
      alert('수정되었습니다.');
    } catch (err) {
      alert('수정 중 오류가 발생했습니다.');
    }
  };

  if (loading) return <div className="pt-32 text-center font-bold">로딩 중...</div>;

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-gray-50 pt-32 px-6 flex flex-col items-center">
        <div className="max-w-sm w-full bg-white p-8 rounded-[30px] shadow-xl text-center border border-gray-100">
          <span className="text-4xl mb-4 block">🔒</span>
          <h2 className="text-xl font-black mb-2 text-sci-dark">비밀글입니다.</h2>
          {inquiry.user_id && (!user || inquiry.user_id !== user.id) ? (
            <p className="text-sm text-red-400 mb-6 font-bold mt-2">이 문의글은 작성자 본인만 <br/>확인할 수 있습니다.</p>
          ) : (
            <>
              <p className="text-xs text-gray-400 mb-6 font-bold uppercase tracking-widest">Enter Password to access</p>
              <input 
                type="password" maxLength={4}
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
            </>
          )}
        </div>
      </div>
    );
  }

  // 💡 [권한 확인] '내가 작성한 글인가?' (비회원 공개글이면 무조건 false)
  const isAuthorMember = user && inquiry.user_id === user.id; // 로그인 회원이 자기가 쓴 글 볼 때
  const isAuthorGuest = !inquiry.user_id && inquiry.is_private && isPasswordVerified; // 비회원이 비밀번호 치고 들어왔을 때
  const isOwner = isAuthorMember || isAuthorGuest; // 둘 중 하나라도 맞으면 이 글의 주인!

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-6">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="bg-white p-10 rounded-[40px] shadow-sm border border-gray-100 relative overflow-hidden">
          <div className="flex justify-between items-start mb-2">
            
            {/* 💡 [추가] 내 글일 때만 수정/삭제 버튼 노출 */}
            {isOwner && !isEditing && (
              <div className="flex gap-3">
                <button onClick={() => setIsEditing(true)} className="flex items-center gap-1 text-xs font-bold text-gray-400 hover:text-sci-blue transition-colors">
                  <Edit3 size={14} /> 수정
                </button>
                <button onClick={handleDelete} className="flex items-center gap-1 text-xs font-bold text-gray-400 hover:text-red-500 transition-colors">
                  <Trash2 size={14} /> 삭제
                </button>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-2 mb-4 text-sm font-bold text-sci-blue">
            <span className="bg-blue-50 px-2 py-1 rounded">작성자: {inquiry.author_masked_id}</span>
            <span className="text-xs text-gray-400 ml-2">{new Date(inquiry.created_at).toLocaleDateString()}</span>
          </div>

          {/* 💡 [추가] 수정 모드일 때와 아닐 때의 화면 분기 */}
          {isEditing ? (
            <div className="space-y-4 animate-fade-in">
              <input 
                value={editTitle} onChange={e => setEditTitle(e.target.value)}
                className="w-full text-xl font-black p-4 bg-gray-50 rounded-2xl outline-none focus:border-sci-blue border-2 border-transparent"
              />
              <textarea 
                value={editContent} onChange={e => setEditContent(e.target.value)} rows={6}
                className="w-full text-gray-600 font-medium p-4 bg-gray-50 rounded-2xl outline-none focus:border-sci-blue border-2 border-transparent resize-none"
              />
              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => { setIsEditing(false); setEditTitle(inquiry.title); setEditContent(inquiry.content); }} className="flex items-center gap-1 px-5 py-2.5 rounded-xl bg-gray-100 text-gray-500 font-bold text-sm hover:bg-gray-200">
                  <X size={16} /> 취소
                </button>
                <button onClick={handleEditSubmit} className="flex items-center gap-1 px-5 py-2.5 rounded-xl bg-sci-blue text-white font-bold text-sm shadow-md hover:brightness-110">
                  <Check size={16} /> 저장
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-black mb-6 text-sci-dark">{inquiry.is_private && '🔒'} {inquiry.title}</h1>
              <p className="text-gray-600 leading-relaxed whitespace-pre-wrap font-medium">{inquiry.content}</p>
            </>
          )}
        </div>

        <div className="space-y-6 pt-4 border-t border-gray-100 mt-8">
  {comments.map((comment) => (
    <div key={comment.id} className="flex flex-col w-full">
      <div className={`w-full p-8 rounded-[35px] border ${
        comment.is_admin 
          ? 'bg-blue-50/50 border-sci-blue/20' 
          : 'bg-gray-50 border-gray-100'
      }`}>
        
        {/* 헤더 (작성자 & 뱃지) */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            {comment.is_admin ? (
              <>
                <div className="w-8 h-8 rounded-full bg-sci-blue text-white flex items-center justify-center font-black text-xs shadow-sm">
                  A
                </div>
                <span className="text-sm font-black text-sci-blue tracking-widest">
                  관리자 답변
                </span>
              </>
            ) : (
              <>
                <div className="w-8 h-8 rounded-full bg-gray-300 text-white flex items-center justify-center font-black text-xs shadow-sm">
                  Q
                </div>
                <span className="text-sm font-black text-gray-500 tracking-widest">
                  추가 문의
                </span>
              </>
            )}
          </div>
          
          {/* 작성일자 (comments에 created_at이 있다면 노출!) */}
          {comment.created_at && (
            <span className="text-xs font-bold text-gray-400">
              {new Date(comment.created_at).toLocaleDateString()}
            </span>
          )}
        </div>

        {/* 본문 내용 */}
        <p className={`pl-11 text-base font-medium leading-loose whitespace-pre-wrap ${
          comment.is_admin ? 'text-gray-800' : 'text-gray-600'
        }`}>
          {comment.content}
        </p>

      </div>
    </div>
  ))}
</div>

        {/* 💡 [수정] 입력창: 이제 '선생님'이나 '관리자'에게만 노출됩니다! */}
        {userRole === 'admin' && (
          <div className="mt-10 p-4 rounded-[35px] border-2 border-sci-blue bg-blue-50 flex gap-4 shadow-xl transition-all">
            <input 
              type="text" 
              placeholder="관리자 답변을 입력하세요..."
              className="flex-1 bg-transparent outline-none px-6 font-bold text-sm text-sci-dark"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handlePostComment()}
            />
            <button 
              onClick={handlePostComment}
              className="px-8 py-4 rounded-[25px] font-black text-xs tracking-widest transition-all active:scale-95 shadow-md bg-sci-blue text-white hover:brightness-110"
            >
              REPLY
            </button>
          </div>
        )}
      </div>
    </div>
  );
}