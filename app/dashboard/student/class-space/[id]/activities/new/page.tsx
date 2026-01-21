'use client';

import React, { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { ArrowLeft, Image as ImageIcon, X, Upload } from 'lucide-react';

export default function NewActivityPage() {
  const router = useRouter();
  const { id: classroomId } = useParams(); // URL에서 classroom_id 추출
  
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [images, setImages] = useState<File[]>([]); // 업로드할 파일들
  const [previews, setPreviews] = useState<string[]>([]); // 미리보기 URL

  // 1. 이미지 선택 및 미리보기 로직
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + images.length > 5) {
      return alert('이미지는 최대 5장까지 업로드 가능합니다.');
    }

    setImages([...images, ...files]);
    const newPreviews = files.map(file => URL.createObjectURL(file));
    setPreviews([...previews, ...newPreviews]);
  };

  // 2. 이미지 삭제 로직
  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
    setPreviews(previews.filter((_, i) => i !== index));
  };

  // 3. 게시글 제출 로직 (Storage 업로드 포함)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) return alert('제목과 내용을 입력해주세요.');
    
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('로그인이 필요합니다.');

      // (1) Supabase Storage에 이미지 업로드
      const uploadedUrls = [];
      for (const file of images) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `activities/${user.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('activity-images') // 미리 생성해둔 스토리지 버킷 이름
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('activity-images')
          .getPublicUrl(filePath);
        
        uploadedUrls.push(publicUrl);
      }

      // (2) class_activities 테이블에 데이터 저장
      const { error: insertError } = await supabase
        .from('class_activities')
        .insert([{
          classroom_id: classroomId,
          student_id: user.id,
          title,
          content,
          image_urls: uploadedUrls // ARRAY 타입에 대응
        }]);

      if (insertError) throw insertError;

      alert('활동 기록이 성공적으로 등록되었습니다!');
      router.push(`/dashboard/student/class-space/${classroomId}`); // 학급 공간으로 복귀
    } catch (err) {
      console.error(err);
      alert('등록 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-4xl mx-auto p-12 bg-white shadow-2xl rounded-[45px] border border-gray-100">
        
        {/* 헤더 */}
        <div className="flex justify-between items-end mb-12">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase mb-2">실험 활동 기록</h1>
            <p className="text-gray-500 font-bold text-lg">오늘 수행한 실험 사진과 소감을 남겨주세요.</p>
          </div>
          <button onClick={() => router.back()} className="flex items-center gap-2 text-base font-black text-gray-400 hover:text-black transition-all pb-1">
            <ArrowLeft size={18} /> 돌아가기
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-10">
          {/* 이미지 업로드 섹션 */}
          <div className="space-y-4">
            <label className="text-sm font-black text-gray-400 uppercase ml-1 tracking-widest mb-3 block">실험 사진 (최대 5장)</label>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {previews.map((url, idx) => (
                <div key={idx} className="relative aspect-square rounded-[25px] overflow-hidden border-2 border-gray-100">
                  <img src={url} alt="preview" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => removeImage(idx)} className="absolute top-2 right-2 bg-black/50 text-white p-1 rounded-full hover:bg-black transition-colors">
                    <X size={16} />
                  </button>
                </div>
              ))}
              {previews.length < 5 && (
                <label className="aspect-square rounded-[25px] border-2 border-dashed border-gray-200 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 hover:border-sci-blue transition-all group">
                  <ImageIcon className="text-gray-300 group-hover:text-sci-blue mb-2" size={32} />
                  <span className="text-xs font-black text-gray-300 group-hover:text-sci-blue">사진 추가</span>
                  <input type="file" multiple accept="image/*" onChange={handleImageChange} className="hidden" />
                </label>
              )}
            </div>
          </div>

          {/* 제목 및 내용 */}
          <div className="flex flex-col">
            <label className="text-sm font-black text-gray-400 uppercase ml-1 tracking-widest mb-3">활동 제목</label>
            <input 
              placeholder="활동 주제를 입력하세요"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full p-5 bg-gray-50 rounded-[22px] font-black text-xl outline-none border-2 border-transparent focus:border-black transition-all"
            />
          </div>

          <div className="flex flex-col">
            <label className="text-sm font-black text-gray-400 uppercase ml-1 tracking-widest mb-3">활동 소감 및 결과</label>
            <textarea 
              placeholder="실험을 통해 무엇을 배웠나요?"
              value={content}
              onChange={e => setContent(e.target.value)}
              rows={8}
              className="w-full p-6 bg-gray-50 rounded-[35px] font-bold text-lg outline-none border-2 border-transparent focus:border-black transition-all resize-none"
            />
          </div>

          {/* 버튼 */}
          <div className="flex gap-4 pt-6">
            <button type="button" onClick={() => router.back()} className="flex-1 bg-gray-100 text-gray-500 p-5 rounded-[25px] font-black text-lg transition-all hover:bg-gray-200">취소</button>
            <button 
              disabled={loading}
              className="flex-[2] bg-black text-white p-5 rounded-[25px] font-black text-lg tracking-widest shadow-xl hover:bg-gray-800 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Upload size={20} />
              {loading ? '업로드 중...' : '활동 기록 완료'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}