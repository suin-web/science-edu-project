import EnzymeSimulation from "@/components/programs/enzyme-simulation/EnzymeSimulation";

export default function EnzymeTestPage() {
  return (
    <main className="min-h-screen bg-slate-900 py-12">
      <div className="container mx-auto px-4">
        {/* 우리가 만든 메인 컨테이너를 배치합니다 */}
        <EnzymeSimulation />
      </div>
    </main>
  );
}