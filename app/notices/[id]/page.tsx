'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Calendar, User, Edit3, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

// 실제 내용을 렌더링하는 내부 컴포넌트
function NoticeDetailContent() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams(); 
  
  // URL에서 type 파라미터 가져오기 (예: ?type=system)
  const noticeType = searchParams.get('type');
  const isSystem = noticeType === 'system';

  const [notice, setNotice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);

  useEffect(() => {
    const initPage = async () => {
      // 1. 현재 로그인한 사용자의 세션 및 프로필 가져오기
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('id, role')
          .eq('id', session.user.id)
          .single();
        setUserProfile(profile);
      }

      // 💡 2. 분기 처리: 시스템 공지면 notices, 아니면 class_notices 테이블 조회!
      const tableName = isSystem ? 'notices' : 'class_notices';
      // 시스템 공지에는 classrooms 조인이 필요 없으므로 선택 쿼리도 다르게 설정
      const selectQuery = isSystem ? '*' : '*, classrooms(name, teacher_id)';

      const { data } = await supabase
        .from(tableName)
        .select(selectQuery)
        .eq('id', id)
        .maybeSingle();

      if (data) setNotice(data);
      setLoading(false);
    };

    initPage();
  }, [id, isSystem]);

  // 삭제 처리 함수
  const handleDelete = async () => {
    if (!confirm('이 공지사항을 정말로 삭제하시겠습니까?')) return;

    // 삭제할 때도 어떤 테이블에서 지울지 결정
    const tableName = isSystem ? 'notices' : 'class_notices';

    const { error } = await supabase
      .from(tableName)
      .delete()
      .eq('id', id);

    if (error) {
      alert('삭제 중 오류가 발생했습니다.');
    } else {
      alert('공지사항이 삭제되었습니다.');
      router.push('/notices'); 
    }
  };

  // 권한 및 상태 판단 로직
  const isAdmin = userProfile?.role === 'admin';
  const isTeacher = userProfile?.role === 'teacher';
  const isGlobalNotice = isSystem; 
  const isMyNotice = notice?.teacher_id === userProfile?.id; 

  const canManage = isAdmin || (isTeacher && isMyNotice);

  if (loading) return <div className="pt-32 text-center font-black">데이터를 불러오는 중입니다...</div>;
  if (!notice) return <div className="pt-32 text-center font-black">공지를 찾을 수 없습니다.</div>;

  return (
    <div className="min-h-screen bg-white pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center mb-10">
          <button 
            onClick={() => router.back()} 
            className="flex items-center gap-2 text-gray-400 font-black hover:text-black transition-all"
          >
            <ArrowLeft size={18} /> 뒤로 가기
          </button>

          {canManage && (
            <div className="flex gap-4">
              <button 
                onClick={() => {
                  if (isAdmin && isGlobalNotice) {
                    router.push(`/dashboard/admin/notices/edit/${id}`);
                  } else {
                    router.push(`/dashboard/teacher/class-space/${notice.classroom_id}/notices/edit/${notice.id}`);
                  }
                }}
                className="flex items-center gap-2 text-gray-500 font-black text-sm hover:text-sci-blue transition-all"
              >
                <Edit3 size={16} /> 수정
              </button>
              <button 
                onClick={handleDelete}
                className="flex items-center gap-2 text-gray-500 font-black text-sm hover:text-red-500 transition-all"
              >
                <Trash2 size={16} /> 삭제
              </button>
            </div>
          )}
        </div>

        <div className="mb-8">
          <span className="text-sm font-black text-sci-blue bg-sci-blue/5 px-3 py-1 rounded-md mb-4 inline-block tracking-wider">
            {notice.is_important || notice.category === 'important' ? '필독 공지' : (isGlobalNotice ? '서비스 공지' : '학급 공지')}
          </span>
          <h1 className="text-4xl font-black tracking-tighter mb-6 leading-tight">{notice.title}</h1>
          <div className="flex items-center gap-6 text-gray-400 font-bold text-sm">
            <span className="flex items-center gap-2">
              <User size={16} /> {isGlobalNotice ? '관리자' : (notice.classrooms?.name || '우리 학급')}
            </span>
            <span className="flex items-center gap-2">
              <Calendar size={16} /> {new Date(notice.created_at).toLocaleDateString()}
            </span>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-10 text-lg leading-relaxed whitespace-pre-wrap font-medium text-gray-700">
          {notice.content}
        </div>
      </div>
    </div>
  );
}

// Next.js 라우터 규칙에 따라 useSearchParams를 사용하는 컴포넌트는 Suspense로 감싸줍니다.
export default function NoticeDetailPage() {
  return (
    <Suspense fallback={<div className="pt-32 text-center font-black">로딩 중...</div>}>
      <NoticeDetailContent />
    </Suspense>
  );
}