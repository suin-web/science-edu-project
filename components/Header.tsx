'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export default function Header() {
  const searchParams = useSearchParams();
  // 주소창에 ?isLoggedIn=true 가 있으면 로그인된 것으로 간주 !! 추후 수정할 것 !!
  const isLoggedIn = searchParams.get('isLoggedIn') === 'true';

  return (
    <header className="fixed top-0 w-full bg-white border-b border-black z-50 h-16">
      <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
        {/* 왼쪽 로고 !! 추후 수정할 것 !! */}
        <Link href="/" className="flex items-center">
          <div className="border-2 border-yellow-400 text-yellow-400 font-bold p-1 text-xs leading-none">
            LOGO<br/>HERE
          </div>
        </Link>

        {/* 오른쪽 영역 */}
        <div className="flex items-center gap-6">
          <button className="text-xl">🔍</button>
          
          {isLoggedIn ? (
            <div className="flex items-center gap-2 cursor-pointer">
              <span className="font-bold text-black">사용자명(구분)</span>
              <span className="text-xs">▼</span>
            </div>
          ) : (
            <Link href="/login" className="text-sm font-bold text-gray-700 hover:text-black">
              로그인
            </Link>
          )}
          
          <button className="text-2xl">☰</button>
        </div>
      </div>
    </header>
  );
}