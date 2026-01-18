'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Trash2, Eye } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function TeacherActivityBoard() {
  const { id, sectionId } = useParams();
  const router = useRouter();
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    fetchPosts();
  }, [sectionId]);

  const fetchPosts = async () => {
    const { data } = await supabase
      .from('class_activity_posts')
      .select('*, profiles(full_name)')
      .eq('section_id', sectionId)
      .order('created_at', { ascending: false });
    if (data) setPosts(data);
  };

  const deletePost = async (postId: string) => {
    if (!confirm('이 게시물을 삭제하시겠습니까?')) return;
    const { error } = await supabase.from('class_activity_posts').delete().eq('id', postId);
    if (!error) fetchPosts();
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-7xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-8 transition-all">
          <ArrowLeft size={18} /> 관리 허브로
        </button>

        <h1 className="text-3xl font-black mb-10 tracking-tight flex items-center gap-3">
          <Eye className="text-sci-blue" /> 학생 활동 모니터링
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {posts.map((post) => (
            <div key={post.id} className="bg-white rounded-[35px] border border-gray-100 overflow-hidden relative group">
              <img src={post.image_url} alt="Post" className="w-full h-48 object-cover" />
              <div className="p-5 flex justify-between items-center">
                <span className="font-black text-sm">{post.profiles?.full_name} 학생</span>
                <button onClick={() => deletePost(post.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                  <Trash2 size={20} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}