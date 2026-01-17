'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { deleteUserProfile } from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function DeleteAccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [password, setPassword] = useState('');
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.push('/login');
      setUser(data.session?.user || null);
    });
  }, []);

  const handleDeleteAccount = async () => {
    // 1. 경고창 띄우기
    const confirmFirst = confirm("정말 삭제하시겠습니까?\n삭제 후 데이터는 절대 되돌릴 수 없습니다.");
    if (!confirmFirst) return;

    const confirmSecond = confirm("마지막 확인입니다. 모든 학습 기록이 사라집니다. 그래도 삭제하시겠습니까?");
    if (!confirmSecond) return;

    setIsPending(true);

    try {
      // 2. 비밀번호 재확인 (로그인을 다시 시도해서 체크)
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: password,
      });

      if (loginError) {
        alert('비밀번호가 일치하지 않습니다.');
        setIsPending(false);
        return;
      }

      // 3. 데이터 삭제 요청
      await deleteUserProfile(user.id);
      
      alert('그동안 이용해주셔서 감사합니다. 계정이 삭제되었습니다.');
      router.push('/');
    } catch (err) {
      alert('처리 중 오류가 발생했습니다. 관리자에게 문의해주세요.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-32 pb-12 px-6 flex justify-center">
      <div className="max-w-md w-full bg-white p-10 rounded-[40px] shadow-xl border border-red-50">
        <div className="text-center mb-10">
          <span className="text-5xl mb-4 block">⚠️</span>
          <h1 className="text-2xl font-black text-red-500 tracking-tighter uppercase">계정 삭제</h1>
          <p className="text-gray-400 text-xs font-bold mt-2 uppercase tracking-widest">주의: 계정 삭제 시 복구가 불가능합니다.</p>
        </div>

        <div className="bg-red-50 p-6 rounded-[30px] mb-8">
          <p className="text-xs text-red-600 font-bold leading-loose text-center">
            작성하신 문의글, 학습 진도, 학급 정보 등<br/>
            모든 데이터가 즉시 삭제되며<br/>
            이 작업은 취소할 수 없습니다.
          </p>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 ml-1 uppercase tracking-widest">Password</label>
            <input 
              type="password" 
              placeholder="현재 비밀번호를 입력하세요"
              className="w-full p-5 bg-gray-50 rounded-2xl outline-none font-black text-center focus:ring-2 focus:ring-red-500 transition-all"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button 
            onClick={handleDeleteAccount}
            disabled={!password || isPending}
            className={`w-full py-5 rounded-2xl font-black text-white shadow-lg transition-all active:scale-95 ${
              password && !isPending ? 'bg-red-500 hover:bg-red-500' : 'bg-gray-200 cursor-not-allowed'
            }`}
          >
            {isPending ? 'PROCESSING...' : '계정 영구 삭제'}
          </button>

          <button 
            onClick={() => router.back()}
            className="w-full py-2 text-gray-400 font-bold text-xs hover:text-gray-600 transition-colors uppercase tracking-widest"
          >
            뒤로 가기
          </button>
        </div>
      </div>
    </div>
  );
}