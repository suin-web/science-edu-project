'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { 
  ArrowLeft, Plus, BookOpen, Trash2, Edit, 
  ChevronRight, MessageCircle, Heart, Pin,
  Image as LucideImage, X, Upload, Camera 
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function TeacherActivitiesPage() {
  const { id } = useParams(); // classroom_id
  const router = useRouter();
  const searchParams = useSearchParams(); // URL 파라미터 읽기

  const [viewMode, setViewMode] = useState<'list' | 'detail' | 'write'>('list');
  const [topics, setTopics] = useState<any[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<any>(null);
  const [activities, setActivities] = useState<any[]>([]);
  
  // URL에 topicId가 있는지 확인 (게시글 상세에서 돌아왔을 때)
  const initialTopicId = searchParams.get('topicId'); 

  // 주제 폼 상태
  const [showForm, setShowForm] = useState(false);
  const [editingTopic, setEditingTopic] = useState<any>(null);
  const [titleInput, setTitleInput] = useState('');
  const [descInput, setDescInput] = useState('');

  // 글쓰기 폼 상태
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchTopics();
  }, [id]);

  // 수업 목록 로딩 완료 시, URL에 topicId가 있다면 해당 피드로 자동 이동
  useEffect(() => {
    if (topics.length > 0 && initialTopicId) {
      const targetTopic = topics.find(t => t.id === initialTopicId);
      if (targetTopic) {
        handleSelectTopic(targetTopic);
      }
    }
  }, [topics, initialTopicId]);

  const fetchTopics = async () => {
    const { data } = await supabase
      .from('activity_topics')
      .select('*')
      .eq('classroom_id', id)
      .order('created_at', { ascending: false });
    if (data) setTopics(data);
  };

  const fetchStudentActivities = async (topicId: string) => {
    const { data } = await supabase
      .from('class_activities')
      .select(`
        *,
        profiles:student_id (full_name, role),
        activity_interactions (reaction_type)
      `)
      .eq('topic_id', topicId)
      .order('is_pinned', { ascending: false }) // 상단 고정 우선 정렬
      .order('created_at', { ascending: false });
    if (data) setActivities(data);
  };

  // --- [생략되었던 부분 복구 시작] ---
  const resetForm = () => {
    setTitleInput(''); 
    setDescInput(''); 
    setEditingTopic(null); 
    setShowForm(false);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTopic) {
      // 주제 수정
      const { error } = await supabase
        .from('activity_topics')
        .update({ title: titleInput, description: descInput } as any)
        .eq('id', editingTopic.id);
      
      if (!error) {
        setTopics(prev => prev.map(t => t.id === editingTopic.id ? { ...t, title: titleInput, description: descInput } : t));
        resetForm();
      }
    } else {
      // 주제 생성
      const { error } = await supabase
        .from('activity_topics')
        .insert([{ title: titleInput, description: descInput, classroom_id: id }]);
      
      if (!error) {
        fetchTopics();
        resetForm();
      }
    }
  };

  const startEdit = (topic: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingTopic(topic);
    setTitleInput(topic.title);
    setDescInput(topic.description);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteTopic = async (topicId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('정말로 삭제하시겠습니까? 게시물도 함께 삭제됩니다.')) return;
    try {
      // 1. 관련된 이미지 삭제를 위해 경로 수집
      const { data: related } = await supabase.from('class_activities').select('image_urls').eq('topic_id', topicId);
      if (related) {
        const paths = related.flatMap(a => a.image_urls || []).map(u => {
          try {
            // URL에서 경로만 추출
            return u.split('activity_images/')[1];
          } catch { return null; }
        }).filter(p => p);
        
        if (paths.length > 0) {
          await supabase.storage.from('activity_images').remove(paths as string[]);
        }
      }
      
      // 2. 활동 및 주제 삭제 (Cascade 설정되어 있으면 주제만 지워도 됨)
      await supabase.from('class_activities').delete().eq('topic_id', topicId);
      await supabase.from('activity_topics').delete().eq('id', topicId);
      
      setTopics(prev => prev.filter(t => t.id !== topicId));
    } catch (err: any) {
      alert('삭제 실패: ' + err.message);
    }
  };
  // --- [생략되었던 부분 복구 끝] ---

  const togglePin = async (activityId: string, currentStatus: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    const { error } = await supabase.rpc('toggle_activity_pin', {
      target_id: activityId,
      new_status: !currentStatus
    });
    if (!error) {
      setActivities(prev => prev.map(act => 
        act.id === activityId ? { ...act, is_pinned: !currentStatus } : act
      ).sort((a, b) => Number(b.is_pinned || 0) - Number(a.is_pinned || 0))); 
    } else {
      alert('고정 설정 실패: ' + error.message);
    }
  };

  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('로그인 필요');

      const uploadedUrls = [];
      for (const file of images) {
        // [수정] 파일명 한글 깨짐 방지 (영어/숫자로 변환)
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `${id}/${session.user.id}/${fileName}`;
        
        await supabase.storage.from('activity_images').upload(filePath, file);
        const { data: urlData } = supabase.storage.from('activity_images').getPublicUrl(filePath);
        uploadedUrls.push(urlData.publicUrl);
      }

      const { error } = await supabase.from('class_activities').insert([{
        classroom_id: id,
        topic_id: selectedTopic.id,
        student_id: session.user.id,
        title: postTitle,
        content: postContent,
        image_urls: uploadedUrls,
        is_pinned: true // 선생님 글은 기본 고정
      }]);

      if (error) throw error;
      alert('등록되었습니다.');
      setPostTitle(''); setPostContent(''); setImages([]); setPreviews([]);
      fetchStudentActivities(selectedTopic.id);
      setViewMode('detail');
    } catch (err: any) {
      alert('등록 실패: ' + err.message);
    } finally {
      setUploading(false);
    }
  };
  
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setImages([...images, ...files]);
    setPreviews([...previews, ...files.map(f => URL.createObjectURL(f))]);
  };

  const handleSelectTopic = (topic: any) => {
    setSelectedTopic(topic);
    fetchStudentActivities(topic.id);
    setViewMode('detail');
  };

  const handleBack = () => {
    if (viewMode === 'write') {
      setViewMode('detail');
    } else if (viewMode === 'detail') {
      setViewMode('list');
      router.replace(`/dashboard/teacher/class-space/${id}/activities`);
    } else {
      router.push(`/dashboard/teacher/class-space/${id}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-6xl mx-auto">
        
        <button onClick={handleBack} className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-8 transition-all">
          <ArrowLeft size={20} /> 
          {viewMode === 'list' ? '학급 홈으로' : viewMode === 'detail' ? '수업 목록으로' : '피드로 돌아가기'}
        </button>

        {viewMode === 'list' && (
           <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="flex justify-between items-center mb-10">
              <div>
                <h1 className="text-4xl font-black tracking-tighter uppercase mb-2">Manage Activities</h1>
                <p className="text-gray-500 font-bold">수업 주제를 생성하고 학생들의 활동을 관리하세요.</p>
              </div>
              <button onClick={() => setShowForm(!showForm)} className="bg-black text-white px-8 py-4 rounded-3xl font-black flex items-center gap-2 hover:bg-blue-600 transition-all shadow-lg">
                {showForm ? <X size={20}/> : <Plus size={20} />} {showForm ? '취소하기' : '새 수업 등록'}
              </button>
            </div>
            
            {showForm && (
              <form onSubmit={handleFormSubmit} className="mb-10 p-8 bg-white rounded-[40px] border-2 border-black shadow-xl animate-in zoom-in-95 duration-200">
                <div className="flex items-center gap-2 mb-6">
                  <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${editingTopic ? 'bg-blue-100 text-blue-600' : 'bg-black text-white'}`}>{editingTopic ? 'EDIT MODE' : 'NEW TOPIC'}</span>
                  <h3 className="text-xl font-black">{editingTopic ? '수업 주제 수정하기' : '새로운 수업 등록하기'}</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <input type="text" placeholder="수업 제목" value={titleInput} onChange={(e) => setTitleInput(e.target.value)} className="p-5 rounded-2xl bg-gray-50 border-none outline-none font-bold text-lg" required />
                  <input type="text" placeholder="수업 설명" value={descInput} onChange={(e) => setDescInput(e.target.value)} className="p-5 rounded-2xl bg-gray-50 border-none outline-none font-bold text-lg" />
                </div>
                <button type="submit" className={`w-full py-4 rounded-2xl font-black text-lg text-white ${editingTopic ? 'bg-blue-600' : 'bg-black'}`}>{editingTopic ? '수정 완료' : '주제 생성 및 배포'}</button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {topics.map(topic => (
                 <div key={topic.id} onClick={() => handleSelectTopic(topic)} className="group bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm hover:shadow-xl cursor-pointer flex justify-between items-center">
                    <div className="flex items-center gap-5">
                      <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center"><BookOpen size={28} /></div>
                      <div><h3 className="text-2xl font-black">{topic.title}</h3></div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={(e) => startEdit(topic, e)} className="p-3 text-gray-300 hover:text-blue-600 hover:bg-blue-50 rounded-full"><Edit size={20} /></button>
                      <button onClick={(e) => handleDeleteTopic(topic.id, e)} className="p-3 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-full"><Trash2 size={20} /></button>
                      <ChevronRight />
                    </div>
                 </div>
              ))}
            </div>
           </div>
        )}

        {viewMode === 'detail' && (
          <div className="animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row justify-between items-end mb-10 border-b border-gray-200 pb-8 gap-4">
              <div>
                <span className="bg-blue-600 text-white px-4 py-1 rounded-lg text-xs font-black uppercase mb-3 inline-block">Management</span>
                <h1 className="text-4xl font-black text-black tracking-tight">{selectedTopic?.title}</h1>
                <p className="mt-2 text-gray-500 font-medium">{selectedTopic?.description}</p>
              </div>
              <button onClick={() => setViewMode('write')} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-2xl font-black flex items-center gap-2 shadow-lg transition-all">
                <Plus size={20} /> 공지/활동 등록
              </button>
            </div>

            <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
              {activities.length > 0 ? activities.map((act) => {
                const likesCount = act.activity_interactions?.filter((i: any) => i.reaction_type === 'like').length || 0;
                const commentsCount = act.activity_interactions?.filter((i: any) => i.reaction_type === 'comment').length || 0;

                return (
                  <div key={act.id} onClick={() => router.push(`/dashboard/teacher/class-space/${id}/activities/${act.id}`)} className={`break-inside-avoid bg-white border rounded-[30px] overflow-hidden shadow-sm hover:shadow-2xl transition-all cursor-pointer group relative ${act.is_pinned ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-100'}`}>
                    <button
                      onClick={(e) => togglePin(act.id, act.is_pinned, e)}
                      className={`absolute top-4 right-4 z-10 p-2 rounded-full shadow-md transition-all ${act.is_pinned ? 'bg-blue-600 text-white' : 'bg-white/80 text-gray-400 hover:bg-blue-600 hover:text-white'}`}
                    >
                      <Pin size={16} className={act.is_pinned ? "fill-current" : ""} />
                    </button>
                    {act.is_pinned && <div className="absolute top-4 left-4 z-10 bg-blue-600 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase flex items-center gap-1 shadow-md"><Pin size={10} fill="currentColor" /> 공지</div>}
                    
                    {act.image_urls?.[0] ? <img src={act.image_urls[0]} alt="" className="w-full h-auto object-cover" /> : <div className="w-full h-48 bg-gray-100 flex items-center justify-center text-gray-300"><LucideImage size={40} /></div>}
                    <div className="p-7">
                      <h4 className="text-xl font-black mb-2">{act.title}</h4>
                      <div className="flex justify-between items-center pt-5 border-t border-gray-50">
                        <span className="text-sm font-black text-gray-800 flex items-center gap-2">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold ${act.profiles?.role === 'teacher' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}>{act.profiles?.full_name?.charAt(0)}</div>
                          {act.profiles?.role === 'teacher' ? '선생님' : act.profiles?.full_name}
                        </span>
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
              }) : <div className="col-span-full py-24 text-center bg-white rounded-[45px] border-2 border-dashed border-gray-200"><p className="text-gray-400 font-black">등록된 게시물이 없습니다.</p></div>}
            </div>
          </div>
        )}

        {viewMode === 'write' && (
          <div className="max-w-2xl mx-auto bg-white p-10 rounded-[45px] shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-300">
            <h2 className="text-3xl font-black mb-8 flex items-center gap-2"><span className="bg-blue-600 text-white p-2 rounded-xl"><Plus size={24}/></span> 공지/활동 등록</h2>
            <form onSubmit={handlePostSubmit} className="space-y-6">
              <input type="text" placeholder="제목" value={postTitle} onChange={(e) => setPostTitle(e.target.value)} className="w-full p-5 rounded-3xl bg-gray-50 border-none outline-none font-bold text-lg" required />
              <textarea placeholder="내용" value={postContent} onChange={(e) => setPostContent(e.target.value)} rows={5} className="w-full p-5 rounded-3xl bg-gray-50 border-none outline-none font-bold text-base" required />
              <div className="flex flex-wrap gap-3">
                {previews.map((url, i) => (<div key={i} className="relative w-20 h-20"><img src={url} className="w-full h-full object-cover rounded-2xl" /></div>))}
                <label className="w-20 h-20 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center cursor-pointer hover:border-blue-500 text-gray-400"><Camera size={24} /><input type="file" accept="image/*" multiple className="hidden" onChange={handleImageChange} /></label>
              </div>
              <button type="submit" disabled={uploading} className="w-full py-5 bg-blue-600 text-white rounded-[30px] font-black text-lg hover:bg-blue-700 transition-all shadow-lg">{uploading ? '등록 중...' : '게시하기'}</button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}