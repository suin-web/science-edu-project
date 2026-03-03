"use client";

export default function IntroScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center">
      <div className="mb-4 px-3 py-1 bg-blue-900/50 border border-blue-500 rounded text-blue-400 text-xs font-mono uppercase tracking-widest">
        # Project File
      </div>
      <h1 className="text-5xl font-black mb-6 bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
        잃어버린 단위를 찾아서
      </h1>
      <div className="bg-slate-900/80 p-6 rounded-xl border border-slate-700 mb-10 max-w-lg text-left shadow-inner">
        <p className="text-slate-300 leading-relaxed text-sm font-mono">
          <span className="text-blue-400 font-bold">서기 202X년:</span> <br/>단위 관리 서버 해킹 발생으로<br/>
          측정 기준이 뒤섞이며 물리 법칙이 오작동하기 시작하였습니다.<br/><br/>
          신입 연구원인 당신의 임무는 흩어진 <span className="text-blue-400">단위 조각</span>을 수집하여<br/>인류의 표준인 <span className="text-emerald-400 font-bold text-base">SI 기본 단위</span>를 복구하는 것입니다.
        </p>
      </div>
      <button onClick={onStart} className="px-12 py-5 bg-blue-600 hover:bg-blue-500 rounded-2xl font-black text-2xl shadow-[0_0_20px_rgba(37,99,235,0.4)] transition-all transform hover:scale-105 active:scale-95">
        연구소 들어가기
      </button>
    </div>
  );
}