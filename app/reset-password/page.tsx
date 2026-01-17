'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import Link from 'next/link';

export default function ResetPassword() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // 비밀번호 일치 확인
    if (password !== confirmPassword) {
      setIsError(true);
      setMessage('비밀번호가 일치하지 않습니다.');
      return;
    }

    setLoading(true);
    setMessage('');
    setIsError(false);

    // Supabase를 이용해 비밀번호 업데이트
    const { error } = await supabase.auth.updateUser({
      password: password
    });

    if (error) {
      setIsError(true);
      setMessage('에러가 발생했습니다: ' + error.message);
    } else {
      setIsError(false);
      setMessage('비밀번호가 성공적으로 변경되었습니다! 잠시 후 로그인 페이지로 이동합니다.');
      
      // 3초 후 로그인 페이지로 이동
      setTimeout(() => {
        router.push('/login');
      }, 3000);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-white rounded-[30px] shadow-xl p-10 border border-gray-100">
        <div className="text-center mb-10">
          <div className="inline-block border-2 border-black text-black font-black p-1 text-xs leading-none mb-6">
            SCIENCE<br/>LAB
          </div>
          <h1 className="text-2xl font-bold text-gray-900 uppercase italic tracking-tighter">Set New Password</h1>
        </div>

        <form onSubmit={handleUpdatePassword} className="space-y-6">
          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase mb-2 ml-1 tracking-widest">New Password</label>
            <input
              type="password"
              placeholder="새로운 비밀번호"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:border-black transition-all font-bold text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase mb-2 ml-1 tracking-widest">Confirm Password</label>
            <input
              type="password"
              placeholder="비밀번호 확인"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:border-black transition-all font-bold text-sm"
              required
            />
          </div>

          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-[#111827] hover:bg-black text-white py-5 rounded-2xl font-black transition-all shadow-lg disabled:opacity-50 active:scale-[0.98] uppercase tracking-widest text-xs"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>

          {message && (
            <p className={`text-center text-xs font-black mt-4 uppercase tracking-tighter ${isError ? 'text-red-500' : 'text-sci-blue'}`}>
              {message}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}