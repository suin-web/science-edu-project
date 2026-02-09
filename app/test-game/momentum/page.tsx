import PhysicsSimulator from "@/components/programs/physics-simulation/PhysicsSimulator";

export default function MomentumTestPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* 헤더 부분 */}
        <header className="mb-12 text-center">
          <div className="inline-block bg-blue-100 text-blue-700 px-4 py-1 rounded-full text-sm font-bold mb-4">
            SCIIT 물리 프로젝트
          </div>
          <h1 className="text-4xl font-black text-gray-900 mb-4 tracking-tight">
            🥚 달걀 보호 대작전 시뮬레이터
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            충돌 시간을 늘려 충격력을 줄이는 물리적 원리를 활용하여 
            달걀을 무사히 착륙시킬 방법을 찾아보세요!
          </p>
        </header>

        {/* 시뮬레이터 컴포넌트 불러오기 */}
        <main className="flex justify-center">
          <PhysicsSimulator />
        </main>

        {/* 하단 설명 가이드 */}
        <footer className="mt-16 max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-sm text-gray-500 border-t border-gray-200 pt-8">
          <div>
            <h4 className="font-bold text-gray-700 mb-2">실험 목표</h4>
            <p>다양한 재료의 특성을 활용해 충돌 시 걸리는 시간을 최대화하여 달걀이 받는 힘을 10N 이하로 조절하세요.</p>
          </div>
          <div>
            <h4 className="font-bold text-gray-700 mb-2">물리 개념</h4>
            <p>충격량($I = F \Delta t$)은 일정할 때, 충돌 시간($\Delta t$)을 늘리면 충격력($F$)이 감소하는 원리를 시각화합니다.</p>
          </div>
          <div>
            <h4 className="font-bold text-gray-700 mb-2">사용 방법</h4>
            <p>채팅창에 구체적인 설계안(예: 솜 10cm, 빨대 다리 등)을 입력하면 AI가 실시간으로 물리 수치를 계산합니다.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}