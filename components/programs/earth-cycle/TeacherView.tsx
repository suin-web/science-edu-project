'use client';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string);

export default function TeacherView() {
  const sendEvent = (action: string) => {
    supabase.channel('water-cycle').send({
      type: 'broadcast',
      event: 'ENV_CHANGE',
      payload: { action },
    });
  };

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="p-5 bg-orange-50 rounded-2xl border border-orange-100 shadow-sm">
        <h4 className="font-bold text-orange-700 mb-3 flex items-center gap-2">☀️ 태양 복사 에너지</h4>
        <button onClick={() => sendEvent('SUN_UP')} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl shadow-md transition-all active:scale-95">에너지 공급 (증발 유도)</button>
      </div>

      <div className="p-5 bg-blue-50 rounded-2xl border border-blue-100 shadow-sm">
        <h4 className="font-bold text-blue-700 mb-3 flex items-center gap-2">🌧️ 기상 제어</h4>
        <button onClick={() => sendEvent('PRECIPITATION')} className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 rounded-xl shadow-md transition-all active:scale-95">강수 시작 (유출/운반 관찰)</button>
      </div>

      <div className="p-5 bg-purple-50 rounded-2xl border border-purple-100 border-dashed">
        <h4 className="font-bold text-purple-700 mb-3 flex items-center gap-2">🛠️ 시스템 테스트</h4>
        <button onClick={() => sendEvent('FORCE_QUIZ')} className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-xl shadow-md transition-all active:scale-95">
          즉시 퀴즈 팝업 테스트
        </button>
        <p className="text-[10px] text-purple-500 mt-2">* 클릭 시 모든 학생에게 즉시 퀴즈가 팝업됩니다.</p>
      </div>
    </div>
  );
}