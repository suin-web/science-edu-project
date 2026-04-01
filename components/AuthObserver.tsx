'use client';

import { useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { getUserProfile } from '@/lib/api';
import { useRouter } from 'next/navigation'; // usePathname 제거

export default function AuthObserver() {
  const router = useRouter();

  useEffect(() => {
    // 최초 1회만 로그인 상태 변화 감시 리스너 등록
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      
      if (session && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        // usePathname 대신 브라우저 객체 활용 (의존성 배열 추가 방지)
        if (window.location.pathname === '/') {
          const profile = await getUserProfile(session.user.id);
          
          if (profile?.role === 'admin') router.push('/admin/dashboard');
          else if (profile?.role === 'teacher') router.push('/dashboard/teacher');
          else if (profile?.role === 'student') router.push('/dashboard/student');
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [router]); // pathname 제거! (router는 Next.js에서 안정적인 객체라 넣어도 무방)

  return null;
}