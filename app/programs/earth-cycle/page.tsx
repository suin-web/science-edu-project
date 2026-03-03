'use client';

import StudentView from '@/components/programs/earth-cycle/StudentView';
import TeacherView from '@/components/programs/earth-cycle/TeacherView';

export default function EarthCycleTestPage() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50 p-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">🌍 지구 시스템 순환 테스트 베드</h1>
        <p className="text-gray-600">교사 패널에서 버튼을 눌러 학생 화면(P5.js)의 변화를 확인하세요.</p>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 교사 영역 */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <span className="bg-blue-100 p-2 rounded-full">👨‍🏫</span> 교사 대시보드
          </h2>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
            <TeacherView />
          </div>
          <div className="bg-blue-50 p-4 rounded-xl text-sm text-blue-800">
            <strong>Tip:</strong> '비 내리기' 버튼을 누르면 브로드캐스트 신호가 Supabase를 통해 전송됩니다.
          </div>
        </section>

        {/* 학생 영역 */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <span className="bg-green-100 p-2 rounded-full">🧑‍🎓</span> 학생 시뮬레이션 (P5.js)
          </h2>
          <div className="bg-white p-2 rounded-2xl shadow-lg border-4 border-gray-800 overflow-hidden flex justify-center">
            <StudentView />
          </div>
        </section>
      </main>

      <footer className="mt-auto pt-8 text-center text-gray-400 text-sm">
        SKIIT Project - Earth Cycle Module Development
      </footer>
    </div>
  );
}