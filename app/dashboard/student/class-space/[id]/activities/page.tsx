'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { 
  ArrowLeft, Camera, X, Upload, BookOpen, ChevronRight, 
  Heart, MessageCircle, Plus, Image as LucideImage, Pin 
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function ActivitiesPage() {
  const { id } = useParams(); // classroom_id
  const router = useRouter();
  const searchParams = useSearchParams(); // URL 파라미터 읽기

  // 화면 전환 상태 ('topics': 수업목록, 'feed': 게시글 피드, 'write': 글쓰기)
  const [viewMode, setViewMode] = useState<'topics' | 'feed' | 'write'>('topics');
  
  const [topics, setTopics] = useState<any[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<any>(null);
  const [activities, setActivities] = useState<any[]>([]);
  
  // 글쓰기 폼 상태
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  // URL에 있는 topicId 값 확인 (상세페이지에서 돌아왔을 때 사용)
  const initialTopicId = searchParams.get('topicId');

  useEffect(() => {
    fetchTopics();
  }, [id]);

  // 수업 목록이 로드되고 URL에 topicId가 있다면 해당 수업 피드로 자동 이동
  useEffect(() => {
    if (topics.length > 0 && initialTopicId) {
      const targetTopic = topics.find(t => t.id === initialTopicId);
      if (targetTopic) {
        handleSelectTopic(targetTopic);
      }
    }
  }, [topics, initialTopicId]);

  // 1. 해당 학급의 수업 목록(Topics) 가져오기
  const fetchTopics = async () => {
    const { data } = await supabase
      .from('activity_topics')
      .select('*')
      .eq('classroom_id', id)
      .order('created_at', { ascending: false });
    if (data) setTopics(data);
  };

  // 2. 선택한 수업에 등록된 게시물들 가져오기 (고정글 우선 정렬)
  const fetchActivities = async (topicId: string) => {
    const { data } = await supabase
      .from('class_activities')
      .select(`
        *,
        profiles:student_id (full_name, role),
        activity_interactions (reaction_type)
      `)
      .eq('topic_id', topicId)
      // [중요] 상단 고정(is_pinned)된 것을 먼저 보여줌
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false });
    if (data) setActivities(data);
  };

  // 수업 선택 시 피드 화면으로 이동
  const handleSelectTopic = (topic: any) => {
    setSelectedTopic(topic);
    fetchActivities(topic.id);
    setViewMode('feed');
  };

  // 이미지 선택 및 미리보기 생성
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + images.length > 5) return alert('최대 5장까지 가능합니다.');
    setImages([...images, ...files]);
    setPreviews([...previews, ...files.map(file => URL.createObjectURL(file))]);
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
    setPreviews(previews.filter((_, i) => i !== index));
  };

  // 게시물 저장
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('로그인이 필요합니다.');

      const uploadedUrls = [];
      for (const file of images) {
        const fileExt = file.name.split('.').pop(); // 확장자 (.jpg 등) 추출
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`; // 랜덤이름 생성
        const filePath = `${id}/${session.user.id}/${fileName}`;

        await supabase.storage.from('activity_images').upload(filePath, file);
        const { data: urlData } = supabase.storage.from('activity_images').getPublicUrl(filePath);
        uploadedUrls.push(urlData.publicUrl);
      }

      const { error: dbError } = await supabase.from('class_activities').insert([{
        classroom_id: id,
        topic_id: selectedTopic.id,
        student_id: session.user.id,
        title,
        content,
        image_urls: uploadedUrls
      }]);

      if (dbError) throw dbError;
      alert('성공적으로 게시되었습니다!');
      
      setTitle(''); setContent(''); setImages([]); setPreviews([]);
      fetchActivities(selectedTopic.id);
      setViewMode('feed');
    } catch (error: any) {
      alert('오류 발생: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  // 뒤로가기 버튼 로직
  const handleBack = () => {
    if (viewMode === 'write') setViewMode('feed');
    else if (viewMode === 'feed') {
      setViewMode('topics');
      // 목록으로 나가면서 URL 파라미터 초기화
      router.replace(`/dashboard/student/class-space/${id}/activities`);
    }
    else router.back();
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* 상단 내비게이션 버튼 */}
        <button 
          onClick={handleBack} 
          className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-8 transition-all"
        >
          <ArrowLeft size={20} /> 
          {viewMode === 'topics' ? '학급 홈으로' : viewMode === 'feed' ? '수업 목록으로' : '피드로 돌아가기'}
        </button>

        {/* 1. 수업 목록 모드 */}
        {viewMode === 'topics' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-10 text-center md:text-left">
              <h1 className="text-4xl font-black tracking-tighter uppercase mb-2">Class Activities</h1>
              <p className="text-gray-500 font-bold">참여할 수업 주제를 선택해 주세요.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {topics.length > 0 ? (
                topics.map((topic) => (
                  <div 
                    key={topic.id}
                    onClick={() => handleSelectTopic(topic)}
                    className="group bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm hover:shadow-xl hover:border-black transition-all cursor-pointer flex justify-between items-center"
                  >
                    <div className="flex items-center gap-5">
                      <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center group-hover:bg-black group-hover:text-white transition-all">
                        <BookOpen size={28} />
                      </div>
                      <div>
                        <h3 className="text-2xl font-black">{topic.title}</h3>
                        <p className="text-sm text-gray-400 font-bold">{topic.description}</p>
                      </div>
                    </div>
                    <ChevronRight className="text-gray-300 group-hover:text-black transition-all" />
                  </div>
                ))
              ) : (
                <div className="col-span-full py-24 text-center bg-white rounded-[45px] border-2 border-dashed border-gray-200">
                  <div className="text-5xl mb-4">📝</div>
                  <p className="text-gray-400 font-black uppercase tracking-widest">아직 등록된 수업 주제가 없습니다.</p>
                  <p className="text-gray-300 text-sm mt-2 font-bold">선생님이 수업을 등록할 때까지 기다려주세요!</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. 수업별 피드 모드 */}
        {viewMode === 'feed' && (
          <div className="animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 border-b border-gray-200 pb-8 gap-4">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="bg-blue-600 text-white px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider">Current Topic</span>
                  <span className="text-gray-400 font-bold">|</span>
                  <span className="text-gray-500 font-medium">{new Date(selectedTopic?.created_at).toLocaleDateString()}</span>
                </div>
                <h1 className="text-4xl font-black text-black tracking-tight">{selectedTopic?.title}</h1>
                <p className="mt-2 text-gray-500 font-medium">{selectedTopic?.description}</p>
              </div>
              
              <button 
                onClick={() => setViewMode('write')}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-3xl font-black flex items-center gap-2 transition-all shadow-lg active:scale-95"
              >
                <Plus size={20} strokeWidth={3} /> 나도 기록하기
              </button>
            </div>

            <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
              {activities.length > 0 ? (
                activities.map((act) => {
                  // 좋아요/댓글 개수 계산
                  const likesCount = act.activity_interactions?.filter((i: any) => i.reaction_type === 'like').length || 0;
                  const commentsCount = act.activity_interactions?.filter((i: any) => i.reaction_type === 'comment').length || 0;

                  return (
                    <div 
                      key={act.id} 
                      onClick={() => router.push(`/dashboard/student/class-space/${id}/activities/${act.id}`)}
                      className={`break-inside-avoid bg-white border rounded-[30px] overflow-hidden shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all cursor-pointer group relative ${act.is_pinned ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-100'}`}
                    >
                      {/* [추가] 상단 고정 뱃지 */}
                      {act.is_pinned && (
                        <div className="absolute top-4 left-4 z-10 bg-blue-600 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase flex items-center gap-1 shadow-md">
                          <Pin size={10} fill="currentColor" /> 공지
                        </div>
                      )}

                      {act.image_urls?.[0] && (
                        <div className="relative overflow-hidden">
                          <img src={act.image_urls[0]} alt={act.title} className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-105" />
                          {act.image_urls.length > 1 && (
                            <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-md text-white px-2 py-1 rounded-lg text-[10px] font-bold">
                              +{act.image_urls.length - 1}
                            </div>
                          )}
                        </div>
                      )}
                      <div className="p-7">
                        <h4 className="text-xl font-black mb-2 group-hover:text-blue-600 transition-colors">{act.title}</h4>
                        <p className="text-sm text-gray-500 font-medium mb-6 line-clamp-3 leading-relaxed">{act.content}</p>
                        
                        <div className="flex justify-between items-center pt-5 border-t border-gray-50">
                          <div className="flex items-center gap-2">
                            {/* [수정] 선생님이면 파란색 뱃지로 표시 */}
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold ${act.profiles?.role === 'teacher' ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-600'}`}>
                              {act.profiles?.full_name?.charAt(0)}
                            </div>
                            <span className="text-sm font-black text-gray-700">
                              {act.profiles?.role === 'teacher' ? '선생님' : act.profiles?.full_name}
                            </span>
                          </div>
                          
                          {/* [추가] 좋아요 및 댓글 개수 표시 */}
                          <div className="flex gap-3 text-gray-400">
                            <div className="flex items-center gap-1">
                              <Heart size={18} className={likesCount > 0 ? "fill-red-500 text-red-500" : ""} />
                              <span className={`text-xs font-bold ${likesCount > 0 ? "text-red-500" : ""}`}>{likesCount}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <MessageCircle size={18} className={commentsCount > 0 ? "fill-blue-500 text-blue-500" : ""} />
                              <span className={`text-xs font-bold ${commentsCount > 0 ? "text-blue-500" : ""}`}>{commentsCount}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="col-span-full py-24 flex flex-col items-center justify-center bg-white rounded-[45px] border-2 border-dashed border-gray-200 w-full">
                  <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                    <LucideImage size={40} className="text-gray-300" />
                  </div>
                  <p className="text-gray-400 font-black uppercase tracking-widest text-lg">아직 올라온 기록이 없어요!</p>
                  <p className="text-gray-300 text-sm mt-2 font-bold">첫 번째로 실험 내용을 공유해볼까요?</p>
                  <button onClick={() => setViewMode('write')} className="mt-6 text-blue-600 font-black border-b-2 border-blue-600 pb-1">지금 바로 작성하기</button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. 글쓰기 모드 */}
        {viewMode === 'write' && (
          <div className="max-w-2xl mx-auto bg-white p-10 rounded-[45px] shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-300">
            <h2 className="text-3xl font-black mb-8 text-black">📸 활동 기록하기</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <input 
                type="text" placeholder="실험 제목 (예: 현미경 관찰 일지)" value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full p-5 rounded-3xl bg-gray-50 border-none outline-none font-bold text-lg focus:ring-2 focus:ring-black"
                required
              />
              <textarea 
                placeholder="오늘 활동에서 느낀 점을 적어주세요." value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={5}
                className="w-full p-5 rounded-3xl bg-gray-50 border-none outline-none font-bold text-base focus:ring-2 focus:ring-black"
                required
              />
              <div className="flex flex-wrap gap-3">
                {previews.map((url, index) => (
                  <div key={index} className="relative w-20 h-20">
                    <img src={url} alt="preview" className="w-full h-full object-cover rounded-2xl border" />
                    <button type="button" onClick={() => removeImage(index)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"><X size={12} /></button>
                  </div>
                ))}
                {previews.length < 5 && (
                  <label className="w-20 h-20 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center cursor-pointer hover:border-black transition-all text-gray-400">
                    <Camera size={24} />
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageChange} />
                  </label>
                )}
              </div>
              <button 
                type="submit" disabled={uploading}
                className="w-full py-5 bg-black text-white rounded-[30px] font-black text-lg hover:bg-blue-600 transition-all shadow-lg flex items-center justify-center gap-2 disabled:bg-gray-300"
              >
                {uploading ? '사진 업로드 중...' : <><Upload size={20} /> 활동 게시하기</>}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}