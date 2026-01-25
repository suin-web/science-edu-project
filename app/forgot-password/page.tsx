'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { supabase } from '@/lib/supabaseClient';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false); // 에러 여부 상태 추가

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setIsError(false);
    
    // 비밀번호 재설정 이메일 발송
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      setIsError(true);
      setMessage('에러가 발생했습니다: ' + error.message);
    } else {
      setIsError(false);
      setMessage('비밀번호 재설정 링크가 이메일로 발송되었습니다. 메일함을 확인해주세요.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-white rounded-[30px] shadow-xl p-10 border border-gray-100">
        <div className="text-center mb-10">
          {/* [수정] 텍스트 로고 -> 이미지 로고 */}
          <Link href="/" className="inline-block mb-6">
            <Image 
              src="/SCIIT.png" 
              alt="SCIIT Logo" 
              width={120} 
              height={50} 
              className="h-12 w-auto object-contain mx-auto"
              priority
            />
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">비밀번호 찾기</h1>
        </div>

        <p className="text-gray-500 text-sm mb-8 text-center leading-relaxed">
          가입하신 이메일 주소를 입력하시면<br/>
          <span className="text-sci-blue font-semibold">비밀번호 재설정 링크</span>를 보내드립니다.
        </p>

        <form onSubmit={handleReset} className="space-y-6">
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2 ml-1">이메일 주소</label>
            <input
              type="email"
              placeholder="example@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:border-sci-blue transition-all"
              required
            />
          </div>

          <button 
            type="submit"
            className="w-full bg-[#111827] hover:bg-black text-white py-4 rounded-2xl font-bold transition-all shadow-lg disabled:opacity-50 active:scale-[0.98]" 
            disabled={loading}
          >
            {loading ? '발송 중...' : '재설정 링크 받기'}
          </button>

          {message && (
            <p className={`text-center text-xs font-bold mt-4 ${isError ? 'text-red-500' : 'text-sci-blue'}`}>
              {message}
            </p>
          )}
        </form>

        <div className="mt-10 text-center">
          <Link href="/login" className="text-sm text-gray-400 font-bold hover:underline">
            로그인 페이지로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}