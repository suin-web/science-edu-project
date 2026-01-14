'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { getUserProfile } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState(''); // 아이디 상태
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      // 만약 DB 설정이 이메일 기반이라면 username 뒤에 @test.com 등을 붙여 처리할 수도 있습니다.
      // 여기서는 입력받은 username을 그대로 사용하여 로그인 시도합니다.
      const { data, error } = await supabase.auth.signInWithPassword({
        email: username.includes('@') ? username : `${username}@test.com`, // 아이디 형식 지원을 위한 처리
        password,
      });

      if (error) throw error;

      if (data.user) {
        const profile = await getUserProfile(data.user.id);
        
        if (profile.role === 'teacher') {
          router.push('/dashboard/teacher');
        } else {
          router.push('/dashboard/student');
        }
      }
    } catch (error: any) {
      setErrorMsg('로그인에 실패했습니다. 아이디와 비밀번호를 확인해주세요.');
      console.error('Login Error:', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-white rounded-[30px] shadow-xl p-10 border border-gray-100">
        <div className="text-center mb-10">
          <Link href="/" className="inline-block border-2 border-black text-black font-black p-1 text-xs leading-none mb-6">
            SCIENCE<br/>LAB
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">로그인</h1>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2 ml-1">아이디</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 focus:outline-none focus:border-sci-blue transition-all"
              placeholder="아이디를 입력하세요"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2 ml-1">비밀번호</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 focus:outline-none focus:border-sci-blue transition-all"
              placeholder="••••••••"
              required
            />
          </div>

          {errorMsg && (
            <p className="text-red-500 text-xs font-bold text-center">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#111827] hover:bg-black text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-gray-200 disabled:opacity-50"
          >
            {loading ? '로그인 중...' : '로그인하기'}
          </button>
        </form>

        <div className="mt-8 text-center text-sm">
          <span className="text-gray-400">계정이 없으신가요?</span>
          <button className="ml-2 text-sci-blue font-bold hover:underline">회원가입</button>
        </div>
      </div>
    </div>
  );
}