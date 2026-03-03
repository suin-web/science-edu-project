"use client";

export default function OutroScreen({ onRestart }: { onRestart: () => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center">
      <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(16,185,129,0.5)]">
        <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h1 className="text-4xl font-black mb-4 text-emerald-400">작전 성공!</h1>
      <p className="text-slate-400 mb-10 max-w-md leading-relaxed">
        연구소의 모든 단위가 정상화되었습니다.<br/>
        이제 인류는 다시 정확한 측정값을 통해<br/>
        과학 발전을 이룰 수 있게 되었습니다.
      </p>
      <button 
        onClick={onRestart}
        className="px-8 py-3 bg-slate-800 hover:bg-slate-700 rounded-lg font-bold text-base transition-all"
      >
        처음으로 돌아가기
      </button>
    </div>
  );
}