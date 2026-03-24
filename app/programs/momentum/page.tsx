import PhysicsSimulator from '@/components/programs/physics-simulation/PhysicsSimulator';

export default function MomentumPage() {
  return (
    // 상단 바 높이를 고려해 pt-24를 부여하고, 전체 배경색을 통일합니다.
    <main className="min-h-screen bg-[#F8FAFC] pt-24 pb-12 px-6 flex items-start justify-center overflow-x-hidden">
      <div className="w-full max-w-[1400px]">
        {/* 타이틀 영역을 시뮬레이터와 분리하여 깔끔하게 배치할 수 있습니다. */}
        {/*<div className="mb-8 px-4">
          <h1 className="text-sm font-black text-indigo-600 uppercase tracking-[0.3em] mb-2">Momentum Simulation</h1>
          <p className="text-2xl font-black text-slate-800">충격량 시뮬레이터</p>
        </div>*/}
        
        {/* 실제 시뮬레이터 컴포넌트 호출 */}
        <PhysicsSimulator />
      </div>
    </main>
  );
}