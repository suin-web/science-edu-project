import React from 'react';
// 경로 설정은 프로젝트 환경에 맞춰서 수정해 줘 (예: @/components/... 또는 ../../components/...)
import PlateBoundaryMain from '@/components/programs/plate-boundary-survival/PlateBoundaryMain';

export default function TestGamePage() {
  return (
    // 전체 화면 배경을 보내준 이미지와 비슷한 다크 네이비 톤으로 설정
    <div className="min-h-screen bg-[#0A0F1C] flex items-center justify-center p-4 font-sans">
      <PlateBoundaryMain />
    </div>
  );
}