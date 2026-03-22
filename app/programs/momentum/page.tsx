import PhysicsSimulator from '@/components/programs/physics-simulation/PhysicsSimulator';

export default function MomentumPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-16 px-6">
      <div className="max-w-7xl mx-auto">
        <header className="mb-12 text-center">
          <h1 className="text-5xl font-black text-slate-900 tracking-tighter">SKIIT MOMENTUM LAB</h1>
          <p className="text-slate-500 mt-4 font-medium">고정 높이 낙하 실험: 충격량과 시간의 관계를 탐구하세요.</p>
        </header>
        <PhysicsSimulator />
      </div>
    </main>
  );
}