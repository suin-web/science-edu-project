'use client';

import { useRouter } from 'next/navigation';
import Header from '@/components/Header';

export default function LoginPage() {
  const router = useRouter();

  const handleLogin = () => {
    // 이동하려는 경로 !! 추후 수정할 것 !!
    router.push('/dashboard/teacher?isLoggedIn=true');
  };

  return (
    <div className="relative min-h-screen bg-white flex flex-col items-center">
      <Header />
      
      <main className="flex flex-col items-center justify-center flex-1 pt-20">
        <h1 className="text-3xl font-bold mb-12">로그인</h1>

        {/* 로그인 박스 */}
        <div className="w-[400px] p-8 border border-black flex flex-col items-center bg-white">
          <div className="w-full border border-black rounded-[20px] overflow-hidden mb-6">
            <input 
              type="text" 
              placeholder="아이디" 
              className="w-full p-4 border-b border-black outline-none text-lg"
            />
            <input 
              type="password" 
              placeholder="비밀번호" 
              className="w-full p-4 outline-none text-lg"
            />
          </div>

          <button 
            onClick={handleLogin}
            className="w-full bg-[#8EBCDF] text-white py-4 rounded-xl text-xl font-bold hover:bg-[#7aa9cc] transition-colors"
          >
            로그인
          </button>
        </div>

        <div className="mt-6 flex gap-4 text-gray-500 text-sm">
          <span>아이디 찾기</span>
          <span>|</span>
          <span>비밀번호 찾기</span>
          <span>|</span>
          <span className="font-bold">회원가입</span>
        </div>
      </main>
    </div>
  );
}