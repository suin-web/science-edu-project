"use client";

import MotionMain from '@/components/programs/motion-analyzer/MotionTrackerMain';

export default function TestGamePage() {
  return (
    <div className="w-full h-screen bg-gray-100 p-4">
      <h1 className="text-2xl font-bold mb-4">운동 상태 분석기 테스트</h1>
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg overflow-hidden">
        <MotionMain />
      </div>
    </div>
  );
}