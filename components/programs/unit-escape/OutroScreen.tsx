"use client";

export default function OutroScreen({ onRestart }: { onRestart: () => void }) {
  return (
    // 💡 포인트: absolute inset-0을 빼고, flex-1과 w-full, h-full을 주어 부모가 준 창 크기만큼만 꽉 채웁니다.
    // overflow-hidden과 rounded-3xl을 추가해서 배경 이미지가 창 모서리를 넘어가지 않고 예쁘게 잘리도록(마스킹) 했습니다.
    <div className="flex-1 relative w-full h-full flex flex-col items-center justify-center text-center overflow-hidden rounded-3xl">
      
      {/* 1. 실험실 배경 이미지 (현재 창 크기 내부에만 꽉 차게) */}
      <div 
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/images/programs/unit-escape/bg_lab_zone.png')" }}
      />
      
      {/* 2. 글씨 가독성을 위한 어두운 오버레이 (사진처럼 배경이 은은하게 보이도록 투명도 조절) */}
      <div className="absolute inset-0 bg-slate-950/60" />

      {/* 3. 실제 콘텐츠 영역 */}
      <div className="relative z-10 flex flex-col items-center justify-center">
        <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(16,185,129,0.6)] animate-bounce">
          <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        
        <h1 className="text-5xl font-black mb-6 text-emerald-400 drop-shadow-lg">작전 성공!</h1>
        
        <div className="bg-slate-900/80 p-8 rounded-2xl border border-emerald-500/30 shadow-2xl mb-10 backdrop-blur-md">
          <p className="text-slate-200 text-lg max-w-md leading-relaxed font-bold">
            연구소의 모든 단위가 정상화되었습니다.<br/>
            이제 인류는 다시 정확한 측정값을 통해<br/>
            과학 발전을 이룰 수 있게 되었습니다.
          </p>
        </div>

        <button 
          onClick={onRestart}
          className="px-10 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl font-black text-lg text-white transition-all hover:scale-105 active:scale-95 shadow-xl"
        >
          처음으로 돌아가기
        </button>
      </div>
      
    </div>
  );
}