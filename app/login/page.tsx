'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient'; 
import { getUserProfile } from '@/lib/api'; 

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(''); 
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      if (error) throw error;

      if (data.user) {
        const profile = await getUserProfile(data.user.id);
        
        if (profile?.role === 'teacher') {
          router.push('/dashboard/teacher');
        } else {
          router.push('/dashboard/student');
        }
      }
    } catch (error: any) {
      if (error.message.includes('Email not confirmed')) {
        setErrorMsg('이메일 인증이 완료되지 않았습니다. 가입하신 메일함을 확인해주세요.');
      } else if (error.message.includes('Invalid login credentials')) {
        setErrorMsg('이메일 주소 또는 비밀번호가 일치하지 않습니다.');
      } else {
        setErrorMsg('로그인 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
      }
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
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2 ml-1">이메일 주소</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 focus:outline-none focus:border-sci-blue transition-all"
              placeholder="example@email.com"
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
            className="w-full bg-[#111827] hover:bg-black text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-gray-200 disabled:opacity-50 active:scale-[0.98]"
          >
            {loading ? '로그인 중...' : '로그인하기'}
          </button>
        </form>

        {/* 하단 링크 영역 수정: 아이디 찾기 | 비밀번호 찾기 | 회원가입 */}
        <div className="mt-8 flex justify-center items-center gap-3 text-[11px] font-bold text-gray-400">
          <Link href="/find-id" className="hover:text-gray-600 transition-colors">
            아이디 찾기
          </Link>
          <span className="text-gray-200 font-normal">|</span>
          <Link href="/forgot-password" className="hover:text-gray-600 transition-colors">
            비밀번호 찾기
          </Link>
          <span className="text-gray-200 font-normal">|</span>
          <Link href="/signup" className="text-sci-blue hover:underline">
            회원가입
          </Link>
        </div>
      </div>
    </div>
  );
}