'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  ArrowLeft, Trash2, User, Calendar, 
  ChevronLeft, ChevronRight, MessageCircle, Heart, 
  Image as LucideImage, Maximize2, Send, X 
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function TeacherActivityDetail() {
  const { id, activityId } = useParams(); // classroom_id, activity_id
  const router = useRouter();

  const [activity, setActivity] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentImgIdx, setCurrentImgIdx] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // 좋아요 & 댓글 상태
  const [likesCount, setLikesCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);
  
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [showComments, setShowComments] = useState(false);

  useEffect(() => {
    fetchSession();
    fetchDetail();
    fetchInteractions();
  }, [activityId]);

  const fetchSession = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) setCurrentUser(session.user);
  };

  const fetchDetail = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('class_activities')
      .select(`
        *,
        profiles:student_id (full_name),
        activity_topics:topic_id (title)
      `)
      .eq('id', activityId)
      .maybeSingle();
    if (data) setActivity(data);
    setLoading(false);
  };

  const fetchInteractions = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    // 1. 좋아요 상태
    const { data: myLike } = await supabase
      .from('activity_interactions')
      .select('id')
      .eq('activity_id', activityId)
      .eq('user_id', session.user.id)
      .eq('reaction_type', 'like')
      .maybeSingle();
    setIsLiked(!!myLike);

    // 2. 좋아요 개수
    const { count } = await supabase
      .from('activity_interactions')
      .select('id', { count: 'exact', head: true })
      .eq('activity_id', activityId)
      .eq('reaction_type', 'like');
    setLikesCount(count || 0);

    // 3. 댓글 목록
    fetchCommentsList();
  };

  const fetchCommentsList = async () => {
    const { data } = await supabase
      .from('activity_interactions')
      .select(`
        *,
        profiles:user_id (full_name, role)
      `)
      .eq('activity_id', activityId)
      .eq('reaction_type', 'comment')
      .order('created_at', { ascending: true });

    if (data) setComments(data);
  };

  // 선생님도 좋아요 누를 수 있음 (칭찬 도장 느낌!)
  const toggleLike = async () => {
    if (likeLoading || !currentUser) return;
    setLikeLoading(true);

    const previousIsLiked = isLiked;
    setIsLiked(!isLiked);
    setLikesCount(prev => isLiked ? prev - 1 : prev + 1);

    try {
      if (previousIsLiked) {
        await supabase.from('activity_interactions').delete()
          .eq('activity_id', activityId).eq('user_id', currentUser.id).eq('reaction_type', 'like');
      } else {
        await supabase.from('activity_interactions').insert([{
            activity_id: activityId, user_id: currentUser.id, reaction_type: 'like'
          }]);
      }
    } catch (error) {
      setIsLiked(previousIsLiked);
      fetchInteractions();
    } finally {
      setLikeLoading(false);
    }
  };

  // 댓글 등록
  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const { error } = await supabase
      .from('activity_interactions')
      .insert([{
        activity_id: activityId,
        user_id: currentUser.id,
        reaction_type: 'comment',
        comment: newComment
      }]);

    if (!error) {
      setNewComment('');
      fetchCommentsList();
      if (!showComments) setShowComments(true);
    } else {
      alert('댓글 등록 실패: ' + error.message);
    }
  };

  // 댓글 삭제
  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('댓글을 삭제하시겠습니까?')) return;
    const { error } = await supabase.from('activity_interactions').delete().eq('id', commentId);
    if (!error) fetchCommentsList();
  };

  // 게시물 강제 삭제 (교사 권한)
  const handleDelete = async () => {
    if (!confirm('정말로 이 게시물을 삭제하시겠습니까? \n복구할 수 없습니다.')) return;

    if (activity.image_urls?.length > 0) {
      const paths = activity.image_urls.map((url: string) => url.split('activity_images/')[1]);
      await supabase.storage.from('activity_images').remove(paths);
    }

    const { error } = await supabase
      .from('class_activities')
      .delete()
      .eq('id', activityId);

    if (!error) {
      alert('게시물이 삭제되었습니다.');
      // 삭제 후 해당 수업 목록으로 정확히 이동
      router.push(`/dashboard/teacher/class-space/${id}/activities?topicId=${activity.topic_id}`);
    } else {
      alert('삭제 실패: ' + error.message);
    }
  };

  // 목록으로 돌아가기 (보던 수업 유지)
  const handleBack = () => {
    if (activity?.topic_id) {
      router.push(`/dashboard/teacher/class-space/${id}/activities?topicId=${activity.topic_id}`);
    } else {
      router.back();
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-black text-gray-300">데이터 로딩 중...</div>;
  if (!activity) return <div className="min-h-screen flex items-center justify-center font-black text-red-400">게시물을 찾을 수 없습니다.</div>;

  return (
    <div className="min-h-screen bg-white pt-28 pb-20 px-6 text-black font-sans relative">
      <div className="max-w-4xl mx-auto">
        
        {/* 상단 네비게이션 */}
        <div className="flex justify-between items-center mb-10">
          <button onClick={handleBack} className="flex items-center gap-2 text-gray-400 font-black hover:text-black transition-all">
            <ArrowLeft size={20} /> 목록으로 돌아가기
          </button>
          
          <button onClick={handleDelete} className="flex items-center gap-2 text-red-400 hover:text-red-600 font-bold bg-red-50 px-4 py-2 rounded-full transition-all text-sm">
            <Trash2 size={18} /> 게시물 삭제
          </button>
        </div>

        <div className="flex flex-col gap-10">
          
          {/* 1. 텍스트 섹션 */}
          <div>
            <span className="bg-blue-600 text-white px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest mb-4 inline-block">
              {activity.activity_topics?.title}
            </span>
            <h1 className="text-4xl font-black text-black leading-tight tracking-tighter mb-6">{activity.title}</h1>
            
            <div className="flex items-center gap-6 text-gray-400 font-bold border-y border-gray-50 py-4 mb-6">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-black">
                  <User size={16} />
                </div>
                <span className="text-black text-sm">{activity.profiles?.full_name} 선생님</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar size={16} />
                <span>{new Date(activity.created_at).toLocaleDateString()}</span>
              </div>
            </div>

            <p className="text-lg text-gray-700 font-medium leading-relaxed whitespace-pre-wrap">
              {activity.content}
            </p>
          </div>

          {/* 2. 이미지 섹션 (중앙 정렬, 작게, 모달 확대) */}
          <div className="relative group max-w-2xl mx-auto w-full">
            <div 
              className="aspect-[4/3] bg-gray-50 rounded-[35px] overflow-hidden border border-gray-100 shadow-xl relative cursor-zoom-in group"
              onClick={() => setIsModalOpen(true)}
            >
              {activity.image_urls && activity.image_urls.length > 0 ? (
                <>
                  <img 
                    src={activity.image_urls[currentImgIdx]} 
                    className="w-full h-full object-contain bg-black/5 transition-transform duration-700 group-hover:scale-105"
                    alt="활동 이미지"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <Maximize2 className="text-white drop-shadow-lg" size={32} />
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-200">
                  <LucideImage size={60} />
                </div>
              )}
            </div>

            {activity.image_urls?.length > 1 && (
              <>
                <button onClick={(e) => { e.stopPropagation(); setCurrentImgIdx(prev => prev > 0 ? prev - 1 : activity.image_urls.length - 1); }} className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 p-3 rounded-full shadow-lg hover:bg-white transition-all text-black"><ChevronLeft size={24} /></button>
                <button onClick={(e) => { e.stopPropagation(); setCurrentImgIdx(prev => (prev + 1) % activity.image_urls.length); }} className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 p-3 rounded-full shadow-lg hover:bg-white transition-all text-black"><ChevronRight size={24} /></button>
                <div className="flex justify-center gap-2 mt-4">
                  {activity.image_urls.map((_: any, i: number) => (
                    <div key={i} className={`h-1.5 rounded-full transition-all ${i === currentImgIdx ? 'w-8 bg-black' : 'w-2 bg-gray-200'}`} />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* 3. 좋아요 & 댓글 섹션 */}
          <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full border-t border-gray-50 pt-8">
            <div className="flex gap-4">
              <button 
                onClick={toggleLike}
                disabled={likeLoading}
                className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-3xl transition-all font-black group ${
                  isLiked ? 'bg-red-50 text-red-500' : 'bg-gray-50 text-gray-400 hover:bg-red-50 hover:text-red-500'
                }`}
              >
                <Heart size={20} className={isLiked ? 'fill-current' : 'group-hover:fill-current'} /> 
                좋아요 {likesCount}
              </button>
              <button 
                onClick={() => setShowComments(!showComments)}
                className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-3xl transition-all font-black group ${
                  showComments ? 'bg-blue-50 text-blue-600' : 'bg-gray-50 text-gray-400 hover:bg-blue-50 hover:text-blue-600'
                }`}
              >
                <MessageCircle size={20} className={showComments ? 'fill-current' : 'group-hover:fill-current'} /> 
                댓글 {comments.length}
              </button>
            </div>

            {/* 댓글 목록 */}
            {showComments && (
              <div className="animate-in slide-in-from-top-2 duration-300">
                <div className="bg-gray-50 rounded-[35px] p-6 mb-4">
                  <div className="max-h-[300px] overflow-y-auto mb-4 space-y-4 pr-2 custom-scrollbar">
                    {comments.length > 0 ? comments.map((comm) => (
                      <div key={comm.id} className={`flex gap-3 ${comm.profiles?.role === 'teacher' ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${comm.profiles?.role === 'teacher' ? 'bg-blue-600 text-white' : 'bg-white text-black border border-gray-200'}`}>
                          {comm.profiles?.full_name?.charAt(0)}
                        </div>
                        <div className={`p-3 rounded-2xl text-sm font-medium max-w-[85%] ${comm.profiles?.role === 'teacher' ? 'bg-blue-100 text-blue-900 rounded-tr-none' : 'bg-white text-gray-700 border border-gray-200 rounded-tl-none'}`}>
                          <div className="flex justify-between items-center gap-4 mb-1">
                            <span className="font-bold text-xs opacity-70">
                              {comm.profiles?.role === 'teacher' ? '선생님' : comm.profiles?.full_name}
                            </span>
                            {/* 교사는 모든 댓글 삭제 가능, 또는 본인 댓글만 삭제 가능 (여기선 본인 것만) */}
                            {comm.user_id === currentUser?.id && (
                              <button onClick={() => handleDeleteComment(comm.id)} className="text-[10px] text-red-400 hover:text-red-600 font-bold">삭제</button>
                            )}
                          </div>
                          <p className="whitespace-pre-wrap">{comm.comment}</p>
                          <span className="text-[10px] opacity-40 block mt-1 text-right">{new Date(comm.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        </div>
                      </div>
                    )) : (
                      <div className="text-center py-8 text-gray-400 text-sm font-bold">작성된 피드백이 없습니다.</div>
                    )}
                  </div>

                  <form onSubmit={handlePostComment} className="relative">
                    <input 
                      type="text" 
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="학생에게 따뜻한 피드백을 남겨주세요..."
                      className="w-full pl-5 pr-12 py-4 rounded-full bg-white border border-gray-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-sm font-bold"
                    />
                    <button 
                      type="submit" 
                      disabled={!newComment.trim()}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:bg-gray-300 transition-all"
                    >
                      <Send size={16} />
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 이미지 확대 모달 */}
      {isModalOpen && activity.image_urls?.length > 0 && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setIsModalOpen(false)}>
          <button onClick={() => setIsModalOpen(false)} className="absolute top-6 right-6 text-white/70 hover:text-white p-2 rounded-full hover:bg-white/10 transition-all"><X size={32} /></button>
          
          <img src={activity.image_urls[currentImgIdx]} className="max-w-full max-h-[90vh] object-contain shadow-2xl rounded-lg" alt="확대된 이미지" onClick={(e) => e.stopPropagation()} />

          {activity.image_urls.length > 1 && (
            <>
              <button onClick={(e) => { e.stopPropagation(); setCurrentImgIdx(prev => prev > 0 ? prev - 1 : activity.image_urls.length - 1); }} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white p-4"><ChevronLeft size={40} /></button>
              <button onClick={(e) => { e.stopPropagation(); setCurrentImgIdx(prev => (prev + 1) % activity.image_urls.length); }} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white p-4"><ChevronRight size={40} /></button>
            </>
          )}
        </div>
      )}
    </div>
  );
}