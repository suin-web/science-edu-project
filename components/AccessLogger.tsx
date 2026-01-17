'use client';

import { useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';

export default function AccessLogger() {
  useEffect(() => {
    const logAccess = async () => {
      // 1. 현재 로그인한 유저 세션 확인
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        // 2. user_access_logs 테이블에 기록
        await supabase.from('user_access_logs').insert([
          { user_id: session.user.id }
        ]);
      }
    };

    logAccess();
  }, []);

  return null; // 화면에는 아무것도 안 보여줌
}