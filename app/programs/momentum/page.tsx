import PhysicsSimulator from '@/components/programs/physics-simulation/PhysicsSimulator';

export default function MomentumPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] pt-24 pb-12 px-6 flex items-start justify-center overflow-x-hidden">
      <div className="w-full max-w-[1400px]">
        <PhysicsSimulator />
      </div>
    </main>
  );
}
