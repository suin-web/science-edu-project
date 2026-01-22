"use client";

import GameBoard from "@/components/programs/element-battle/GameBoard";

export default function ElementBattleTestPage() {
  return (
    <main className="min-h-screen bg-slate-950">
      {/* 원소 배틀 컴포넌트만 불러옵니다. */}
      <GameBoard />
      
      {/* 현재 페이지 위치 표시 (협업 시 유용) */}
      <div className="fixed top-4 right-4 bg-blue-600 text-white px-3 py-1 rounded-md text-[10px] font-mono opacity-50">
        TEST_PATH: /test-game/element-battle
      </div>
    </main>
  );
}