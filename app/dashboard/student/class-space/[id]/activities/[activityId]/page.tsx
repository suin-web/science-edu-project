'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import Header from '@/components/Header';
import { ArrowLeft, Heart, MessageCircle, User, Calendar, Send } from 'lucide-react';

export default function ActivityDetailPage() {
  const { id: classroomId, activityId } = useParams();
  const router = useRouter();
  
  const [activity, setActivity] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [likeCount, setLikeCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivityData();
  }, [activityId]);

  // 1. 데이터 불러오기 (게시글, 좋아요, 댓글)
  const fetchActivityData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      // 게시글 상세 정보
      const { data: actData } = await supabase
        .from('class_activities')
        .select('*, students(name)')
        .eq('id', activityId)
        .single();
      
      if (actData) {
        setActivity(actData);
        
        // 좋아요(심쿵) 개수 및 내 참여 여부 확인
        const { data: likes } = await supabase
          .from('activity_interactions')
          .select('*')
          .eq('activity_id', activityId)
          .eq('interaction_type', 'like');
        
        setLikeCount(likes?.length || 0);
        setIsLiked(likes?.some(l => l.student_id === user?.id) || false);

        // 댓글 가져오기
        const { data: comms } = await supabase
          .from('activity_interactions')
          .select('*, students(name)')
          .eq('activity_id', activityId)
          .eq('interaction_type', 'comment')
          .order('created_at', { ascending: true });
        
        setComments(comms || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // 2. 심쿵(좋아요) 토글 기능
  const toggleLike = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return alert('로그인이 필요합니다.');

    if (isLiked) {
      await supabase.from('activity_interactions').delete()
        .eq('activity_id', activityId).eq('student_id', user.id).eq('interaction_type', 'like');
      setLikeCount(prev => prev - 1);
    } else {
      await supabase.from('activity_interactions').insert([
        { activity_id: activityId, student_id: user.id, interaction_type: 'like' }
      ]);
      setLikeCount(prev => prev + 1);
    }
    setIsLiked(!isLiked);
  };

  // 3. 댓글 작성 기능
  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return alert('로그인이 필요합니다.');

    const { error } = await supabase.from('activity_interactions').insert([
      { 
        activity_id: activityId, 
        student_id: user.id, 
        interaction_type: 'comment', 
        content: newComment 
      }
    ]);

    if (!error) {
      setNewComment('');
      fetchActivityData(); // 댓글 목록 갱신
    }
  };

  if (loading) return <div className="min-h-screen bg-white flex items-center justify-center font-black text-gray-200">LOADING...</div>;

  return (
    <div className="min-h-screen bg-[#F0F2F5] font-sans">
      <Header />
      <main className="pt-32 pb-20 px-6 flex justify-center">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* 왼쪽: 활동 내용 (패들렛 카드 스타일) */}
          <div className="lg:col-span-2 space-y-6">
            <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-400 font-black hover:text-black transition-all mb-4">
              <ArrowLeft size={18} /> BACK TO BOARD
            </button>

            <div className="bg-white rounded-[40px] overflow-hidden shadow-sm border border-gray-100">
              {/* 이미지 슬라이더 (다중 이미지 대응) */}
              <div className="flex overflow-x-auto snap-x no-scrollbar bg-gray-50">
                {activity?.image_urls?.map((url: string, idx: number) => (
                  <img key={idx} src={url} alt="activity" className="w-full aspect-video object-cover snap-center shrink-0" />
                ))}
              </div>

              <div className="p-10">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h1 className="text-3xl font-black tracking-tighter mb-2">{activity?.title}</h1>
                    <div className="flex items-center gap-4 text-gray-400 font-bold text-sm">
                      <span className="flex items-center gap-1"><User size={14} /> {activity?.students?.name}</span>
                      <span className="flex items-center gap-1"><Calendar size={14} /> {new Date(activity?.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  {/* 심쿵 버튼 */}
                  <button 
                    onClick={toggleLike}
                    className={`flex flex-col items-center gap-1 transition-all ${isLiked ? 'text-red-500 scale-110' : 'text-gray-300 hover:text-red-400'}`}
                  >
                    <Heart size={32} fill={isLiked ? "currentColor" : "none"} />
                    <span className="font-black text-xs">{likeCount} 심쿵</span>
                  </button>
                </div>
                
                <p className="text-lg text-gray-600 font-bold leading-relaxed whitespace-pre-wrap border-t border-gray-50 pt-8">
                  {activity?.content}
                </p>
              </div>
            </div>
          </div>

          {/* 오른쪽: 피드백/댓글 영역 */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-[40px] p-8 shadow-sm border border-gray-100 h-[calc(100vh-200px)] flex flex-col">
              <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                <MessageCircle size={22} className="text-sci-blue" /> 피드백 <span className="text-sci-blue">{comments.length}</span>
              </h3>

              {/* 댓글 목록 */}
              <div className="flex-1 overflow-y-auto pr-2 space-y-6 no-scrollbar">
                {comments.map((comm) => (
                  <div key={comm.id} className="bg-gray-50 p-5 rounded-[25px]">
                    <div className="flex justify-between mb-2">
                      <span className="font-black text-sm text-black">{comm.students?.name}</span>
                      <span className="text-[10px] font-bold text-gray-300">{new Date(comm.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>
                    <p className="text-gray-600 font-bold text-sm leading-snug">{comm.content}</p>
                  </div>
                ))}
              </div>

              {/* 댓글 입력창 */}
              <form onSubmit={handleCommentSubmit} className="mt-6 relative">
                <input 
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="따뜻한 한마디를 남겨주세요!"
                  className="w-full p-4 pr-12 bg-gray-100 rounded-2xl font-bold text-sm outline-none focus:ring-2 ring-sci-blue/20 transition-all"
                />
                <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-sci-blue hover:scale-110 transition-all">
                  <Send size={20} />
                </button>
              </form>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}