'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation'; // useSearchParams 추가
import { supabase } from '@/lib/supabaseClient';
import Header from '@/components/Header';
import { ArrowLeft, Edit3, Trash2, Users, Layout, Save, User } from 'lucide-react';

export default function TeacherActivityManagementList() {
  const { id: classroomId } = useParams();
  const searchParams = useSearchParams();
  const sectionId = searchParams.get('sectionId'); // URL에서 ?sectionId= 값을 가져와
  
  const router = useRouter();

  const [posts, setPosts] = useState<any[]>([]);
  const [sectionTitle, setSectionTitle] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (sectionId) {
      fetchSectionData();
    }
  }, [sectionId]);

  // 1. 섹션 정보 및 학생 게시물 로드
  const fetchSectionData = async () => {
    setLoading(true);
    try {
      // 섹션 타이틀 가져오기
      const { data: section } = await supabase
        .from('class_activity_sections')
        .select('title')
        .eq('id', sectionId)
        .single();
      if (section) setSectionTitle(section.title);

      // 학생들이 해당 섹션에 올린 게시물 목록 가져오기
      const { data: activities } = await supabase
        .from('class_activities')
        .select('*, profiles(full_name)')
        .eq('classroom_id', classroomId)
        .order('created_at', { ascending: false });
      
      setPosts(activities || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // 2. 섹션 제목 수정 기능
  const handleUpdateTitle = async () => {
    const { error } = await supabase
      .from('class_activity_sections')
      .update({ title: sectionTitle })
      .eq('id', sectionId);
    
    if (!error) {
      setIsEditingTitle(false);
      alert('게시판 제목이 수정되었습니다.');
    }
  };

  // 3. 학생 게시물 삭제 기능 (관리 권한)
  const handleDeletePost = async (postId: string) => {
    if (!confirm('이 게시물을 삭제하시겠습니까? 학생의 활동 기록이 사라집니다.')) return;

    const { error } = await supabase
      .from('class_activities')
      .delete()
      .eq('id', postId);
    
    if (!error) {
      setPosts(posts.filter(p => p.id !== postId));
      alert('삭제되었습니다.');
    }
  };

  if (loading) return <div className="min-h-screen bg-white flex items-center justify-center font-black text-gray-200 uppercase">Managing...</div>;

  return (
    <div className="min-h-screen bg-[#F8F9FA] font-sans">
      <Header />
      <main className="pt-32 pb-20 px-6 flex justify-center">
        <div className="max-w-7xl w-full">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
            <div className="flex-1">
              <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-6 transition-all uppercase text-xs tracking-widest">
                <ArrowLeft size={16} /> back to classroom
              </button>
              
              <div className="flex items-center gap-4">
                {isEditingTitle ? (
                  <div className="flex items-center gap-2 bg-white p-2 rounded-2xl border-2 border-sci-blue shadow-inner">
                    <input 
                      value={sectionTitle}
                      onChange={(e) => setSectionTitle(e.target.value)}
                      className="bg-transparent text-3xl font-black outline-none px-2"
                    />
                    <button onClick={handleUpdateTitle} className="p-2 bg-sci-blue text-white rounded-xl hover:bg-blue-600 transition-colors">
                      <Save size={20} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-4 group">
                    <h1 className="text-5xl font-black tracking-tighter uppercase text-black">{sectionTitle || '활동 게시판'}</h1>
                    <button onClick={() => setIsEditingTitle(true)} className="p-2 text-gray-300 hover:text-sci-blue transition-colors opacity-0 group-hover:opacity-100">
                      <Edit3 size={24} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white px-6 py-4 rounded-[25px] border border-gray-100 shadow-sm flex items-center gap-3">
              <Users className="text-sci-blue" size={20} />
              <span className="font-black text-gray-400 uppercase text-xs">Total Posts: <span className="text-black">{posts.length}</span></span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {posts.map((post) => (
              <div key={post.id} className="bg-white rounded-[40px] overflow-hidden shadow-sm border border-gray-100 flex flex-col group hover:shadow-xl transition-all relative">
                <div className="aspect-square bg-gray-50 relative overflow-hidden">
                  {post.image_urls && post.image_urls.length > 0 ? (
                    <img src={post.image_urls[0]} alt="activity" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-200"><Layout size={40} /></div>
                  )}
                  <button 
                    onClick={() => handleDeletePost(post.id)}
                    className="absolute top-4 right-4 p-3 bg-white/90 text-red-500 rounded-2xl shadow-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500 hover:text-white"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>

                <div className="p-8 flex-1 flex flex-col">
                  <h3 className="text-xl font-black mb-2 line-clamp-1">{post.title}</h3>
                  <p className="text-gray-400 font-bold text-sm mb-6 flex items-center gap-1">
                    <User size={12} /> {post.profiles?.full_name} 학생
                  </p>
                  <button 
                    onClick={() => router.push(`/dashboard/teacher/class-space/${classroomId}/activities/${post.id}`)}
                    className="mt-auto w-full py-4 bg-gray-50 rounded-2xl font-black text-xs text-gray-400 hover:bg-black hover:text-white transition-all uppercase tracking-widest"
                  >
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>

          {posts.length === 0 && (
            <div className="text-center py-40 border-2 border-dashed border-gray-100 rounded-[50px]">
              <p className="text-xl font-black text-gray-200 uppercase tracking-widest">No activities recorded yet</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}