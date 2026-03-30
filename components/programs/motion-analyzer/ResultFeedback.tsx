'use client';

import React, { useMemo } from 'react';

interface PathPoint {
  x: number;
  y: number;
  time: number;
}

interface ResultFeedbackProps {
  path: PathPoint[];
  onRestart: () => void;
}

export default function ResultFeedback({ path, onRestart }: ResultFeedbackProps) {
  // 1. 분석 화면과 동일한 방식으로 5개의 점을 추출하고 '모범 답안' 속도를 계산합니다.
  const expectedAnswers = useMemo(() => {
    if (!path || path.length === 0) return [];

    const step = Math.max(1, Math.floor(path.length / 5));
    const sampled = path.filter((_, index) => index % step === 0).slice(0, 5);
    const pxToMeter = 0.01; // AnalysisForm의 기본 척도 적용 (100px = 1m)

    return sampled.map((p, i) => {
      // 위치(누적 이동 거리) 계산
      const dxTotal = p.x - path[0].x;
      const dyTotal = p.y - path[0].y;
      const position = Math.sqrt(dxTotal * dxTotal + dyTotal * dyTotal) * pxToMeter;

      // 속도(구간 속도) 계산: v = Δs / Δt
      let velocity = 0;
      if (i > 0) {
        const prev = sampled[i - 1];
        const dt = p.time - prev.time;
        const dx = p.x - prev.x;
        const dy = p.y - prev.y;
        const dist = Math.sqrt(dx * dx + dy * dy) * pxToMeter;
        velocity = dist / dt;
      }

      return {
        time: p.time.toFixed(2),
        position: position.toFixed(2),
        velocity: velocity.toFixed(2),
      };
    });
  }, [path]);

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 animate-fade-in-up">
      
      {/* 1. 결과 타이틀 및 축하 메시지 */}
      <div className="text-center space-y-4 bg-gradient-to-r from-blue-50 to-indigo-50 p-8 rounded-3xl border border-blue-100">
        <div className="inline-block p-3 bg-white rounded-full shadow-sm mb-2">
          <span className="text-4xl">🎉</span>
        </div>
        <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">실험 분석 완료!</h2>
        <p className="text-lg text-gray-600">
          직접 계산한 속도와 컴퓨터가 분석한 예상 정답을 비교해 보세요.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* 2. 모범 답안 표 */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-md">
          <h3 className="font-bold text-gray-800 mb-4 text-xl flex items-center gap-2">
            <span className="text-blue-500">💡</span> 컴퓨터 연산 결과 (정답)
          </h3>
          <table className="w-full text-center border-collapse text-sm md:text-base">
            <thead>
              <tr className="bg-blue-50 text-blue-900">
                <th className="py-3 px-2 rounded-tl-lg">시간 (s)</th>
                <th className="py-3 px-2">위치 (m)</th>
                <th className="py-3 px-2 rounded-tr-lg">속도 (m/s)</th>
              </tr>
            </thead>
            <tbody>
              {expectedAnswers.map((row, index) => (
                <tr key={index} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-2 font-medium text-gray-600">{row.time}</td>
                  <td className="py-3 px-2 font-medium text-gray-600">{row.position}</td>
                  <td className="py-3 px-2 font-bold text-blue-600 bg-blue-50/30">
                    {index === 0 ? '-' : row.velocity}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-gray-400 mt-3 text-right">
            * 척도(100px=1m) 기준 구간 속도입니다.
          </p>
        </div>

        {/* 3. 과학적 개념 피드백 (핵심 성취기준) */}
        <div className="flex flex-col gap-4">
          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-6 rounded-2xl shadow-lg text-white">
            <h3 className="font-bold text-xl mb-3 flex items-center gap-2">
              <span>🚀</span> 실험에 숨겨진 물리 법칙
            </h3>
            <div className="space-y-3 text-indigo-50 leading-relaxed text-sm md:text-base">
              <p>
                <strong>중력장 내의 운동:</strong> 지구의 중력은 항상 연직 아래 방향으로 작용합니다.
              </p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li><strong>자유 낙하:</strong> 속도가 초당 약 9.8m/s 씩 일정하게 증가하는 등가속도 운동을 합니다.</li>
                <li><strong>수평으로 던진 물체:</strong> 수평으로는 등속 직선 운동을, 연직으로는 자유 낙하 운동을 동시에 합니다.</li>
              </ul>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-md">
             <h3 className="font-bold text-gray-800 mb-2">🤔 오차가 발생했다면?</h3>
             <p className="text-sm text-gray-600 leading-relaxed">
               계산한 값과 정답이 완벽히 일치하지 않아도 괜찮습니다! 실제 실험에서는 <strong>공기 저항</strong>, <strong>카메라 렌즈의 왜곡</strong>, <strong>픽셀 지정의 미세한 오차</strong> 등이 발생할 수 있습니다. 이러한 오차의 원인을 생각해보는 것이 진짜 과학 탐구입니다.
             </p>
          </div>
        </div>
      </div>

      {/* 4. 다시 시작 버튼 */}
      <div className="flex justify-center pt-6">
        <button 
          onClick={onRestart}
          className="px-8 py-4 bg-gray-900 text-white rounded-xl font-bold text-lg shadow-lg hover:bg-gray-800 hover:shadow-xl transition-all flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
          처음부터 다시 실험하기
        </button>
      </div>

    </div>
  );
}