import EnzymeSimulation from "@/components/programs/enzyme-simulation/EnzymeSimulation";

export default function EnzymeTestPage() {
  return (
    // ✅ bg-slate-900을 bg-white로 변경하여 테두리 색상 통일
    // ✅ py-12를 줄여 상단 여백 최소화
    <main className="min-h-screen bg-white py-4">
      {/* ✅ container mx-auto px-4를 제거하여 화면 전체 너비 활용 */}
      <div className="w-full">
        <EnzymeSimulation />
      </div>
    </main>
  );
}