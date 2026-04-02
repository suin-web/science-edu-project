import type { Viewport } from 'next';
import UnitEscapeMain from '@/components/programs/unit-escape/UnitEscapeMain';

// 💡 1. 맨 위에 있던 "use client"; 를 삭제했습니다.
// 💡 2. 모바일 확대 방지 코드를 여기에 추가합니다.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false, // 두 손가락 줌 방지!
};

export default function TestGamePage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <UnitEscapeMain />
    </div>
  );
}