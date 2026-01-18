'use client';

import { useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { getUserProfile } from '@/lib/api';
import { useRouter, usePathname } from 'next/navigation';

export default function AuthObserver() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // 로그인 상태 변화를 감시하는 리스너
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      // 1. 로그인했거나 이메일 링크로 들어와서 세션이 생겼을 때
      if (session && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        const profile = await getUserProfile(session.user.id);
        
        // 현재 위치가 메인 페이지('/')일 때만 자동 이동시켜서 방해하지 않도록 설정
        if (pathname === '/') {
          if (profile?.role === 'admin') router.push('/admin/dashboard');
          else if (profile?.role === 'teacher') router.push('/dashboard/teacher');
          else if (profile?.role === 'student') router.push('/dashboard/student');
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [router, pathname]);

  return null; // 화면에는 아무것도 안 보여줌
}