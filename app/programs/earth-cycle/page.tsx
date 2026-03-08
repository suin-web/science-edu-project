import MainGame from '@/components/programs/earth-cycle/MainGame';

export default function EarthCyclePage() {
  return (
    <main className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-black text-white mb-2">지구 시스템 가디언</h1>
        <p className="text-slate-400">각 권역의 잠금을 해제하고 물질 순환을 완성하세요!</p>
      </div>
      
      {/* 메인 게임 컴포넌트 호출 */}
      <MainGame />
    </main>
  );
}