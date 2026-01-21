'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation'; // useSearchParams 추가
import { Camera, ArrowLeft, Heart, X, UploadCloud } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import Link from 'next/link'; // 상세 페이지 이동을 위한 Link 추가

export default function StudentActivityBoard() {
  const { id } = useParams(); // classroom_id는 URL 경로에서 가져와
  const searchParams = useSearchParams(); // 쿼리 스트링을 읽기 위한 훅
  const sectionId = searchParams.get('sectionId'); // URL의 ?sectionId= 값을 가져와
  
  const router = useRouter();
  const [posts, setPosts] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [sectionTitle, setSectionTitle] = useState('');

  useEffect(() => {
    if (sectionId) {
      fetchPosts();
      fetchSectionInfo();
    }
  }, [sectionId]);

  // 섹션 정보(제목) 가져오기
  const fetchSectionInfo = async () => {
    const { data } = await supabase
      .from('class_activity_sections')
      .select('title')
      .eq('id', sectionId)
      .single();
    if (data) setSectionTitle(data.title);
  };

  // 해당 섹션의 게시물 목록 가져오기
  const fetchPosts = async () => {
    const { data } = await supabase
      .from('class_activity_posts')
      .select('*, profiles(full_name)')
      .eq('section_id', sectionId)
      .order('created_at', { ascending: false });
    if (data) setPosts(data);
  };

  // 이미지 업로드 로직
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      const file = e.target.files?.[0];
      if (!file) return;

      const { data: { session } } = await supabase.auth.getSession();
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `activities/${sectionId}/${session?.user.id}/${fileName}`;

      // 1. Storage에 이미지 업로드
      const { error: uploadError } = await supabase.storage.from('class-files').upload(filePath, file);
      if (uploadError) throw uploadError;

      // 2. 이미지 공개 URL 가져오기
      const { data: { publicUrl } } = supabase.storage.from('class-files').getPublicUrl(filePath);

      // 3. DB에 게시물 정보 저장
      await supabase.from('class_activity_posts').insert([{
        section_id: sectionId,
        student_id: session?.user.id,
        image_url: publicUrl,
        content: '' 
      }]);

      fetchPosts();
    } catch (error) {
      alert('업로드 중 오류가 발생했습니다.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-7xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-400 font-black hover:text-black mb-8 transition-all">
          <ArrowLeft size={18} /> 수업 목록으로
        </button>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
          <div>
            <span className="text-sci-blue font-black text-xs uppercase tracking-widest mb-2 block">Our Lab Record</span>
            <h1 className="text-4xl font-black tracking-tighter uppercase">{sectionTitle || '실험 활동 게시판'}</h1>
          </div>
          
          <label className="flex items-center gap-3 px-8 py-4 bg-black text-white rounded-[25px] font-black cursor-pointer hover:bg-sci-blue transition-all active:scale-95">
            {uploading ? <UploadCloud className="animate-bounce" /> : <Camera size={20} />}
            <span>{uploading ? '업로드 중...' : '내 결과 올리기'}</span>
            <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} disabled={uploading} />
          </label>
        </div>

        {/* 게시물 그리드 (패들렛 스타일) */}
        <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6 space-y-6">
          {posts.map((post) => (
            /* 상세 페이지([activityId])로 연결되는 Link 추가 */
            <Link 
              key={post.id} 
              href={`/dashboard/student/class-space/${id}/activities/${post.id}`}
              className="block break-inside-avoid bg-white rounded-[35px] shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl transition-all group cursor-pointer"
            >
              <img src={post.image_url} alt="Post" className="w-full h-auto" />
              <div className="p-6">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-[10px] font-black">
                      {post.profiles?.full_name?.charAt(0) || 'U'}
                    </div>
                    <span className="font-black text-sm">{post.profiles?.full_name}</span>
                  </div>
                  <button className="flex items-center gap-1 text-gray-300 hover:text-red-500 transition-colors">
                    <Heart size={18} />
                    <span className="text-xs font-bold">12</span>
                  </button>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}