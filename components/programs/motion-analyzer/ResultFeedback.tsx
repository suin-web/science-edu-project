'use client';

import { useState } from 'react';
import { downloadCsv, formatNumber } from './motionUtils';
import type { AnalysisResult, CaptureResult, Observation } from './motionUtils';

interface Props { capture: CaptureResult; analysis: AnalysisResult; onRestart: () => void; onBack: () => void }
const LABEL: Record<Observation, string> = {
  '': '미선택', INCREASE: '점차 증가한다', SIMILAR: '대체로 비슷하다', DECREASE: '점차 감소한다', UNCLEAR: '자료로 판단하기 어렵다',
};
function compare(entered: string | undefined, reference: number | null) {
  if (reference == null) return '—';
  if (entered === undefined || entered.trim() === '') return '미입력';
  const value = Number(entered);
  if (!Number.isFinite(value)) return '수치 확인';
  const difference = Math.abs(value - reference);
  const tolerance = Math.max(0.05, Math.abs(reference) * 0.05);
  return difference <= tolerance ? '기준 계산과 가까움' : `차이 ${difference.toFixed(2)}`;
}

export default function ResultFeedback({ capture, analysis, onRestart, onBack }: Props) {
  const [showFullTable, setShowFullTable] = useState(false);
  const visibleRows = showFullTable ? analysis.rows : analysis.rows.slice(0,8);
  const is2D = analysis.motion === 'HORIZONTAL_PROJECTILE';
  const isSlope = analysis.motion === 'INCLINED_PLANE';
  const unit = analysis.metersPerPixel ? (analysis.mode === 'BASIC' ? 'cm' : 'm') : 'px';
  const vUnit = analysis.metersPerPixel ? (analysis.mode === 'BASIC' ? 'cm/s' : 'm/s') : 'px/s';
  const accelerationUnit = analysis.metersPerPixel ? 'm/s²' : 'px/s²';
  const isBasic = analysis.mode === 'BASIC';
  const exportRows = () => downloadCsv('motion-lesson-analysis.csv', [
    ['target_time_s', 'actual_time_s', `x_${unit}`, `y_${unit}`, `s_${unit}`, `interval_dx_${unit}`, `interval_dy_${unit}`, `interval_ds_${unit}`, `average_vx_${vUnit}`, `average_vy_${vUnit}`, `average_vs_${vUnit}`, `acceleration_${vUnit}_per_s`, 'status'],
    ...analysis.rows.map(r => [
      r.time.toFixed(4), r.actualTime?.toFixed(5) ?? '', r.x?.toFixed(4) ?? '', r.y?.toFixed(4) ?? '', r.s?.toFixed(4) ?? '',
      r.deltaX?.toFixed(4) ?? '', r.deltaY?.toFixed(4) ?? '', r.deltaS?.toFixed(4) ?? '', r.vx?.toFixed(4) ?? '', r.vy?.toFixed(4) ?? '', r.vs?.toFixed(4) ?? '', r.a?.toFixed(4) ?? '', r.status,
    ]),
  ]);
  return <div className="space-y-6 text-gray-900">
    <header className="bg-blue-50 rounded-2xl p-6 text-center space-y-2">
      <h2 className="text-2xl font-extrabold">3. 운동 실험 결과와 해석</h2>
      <p className="text-gray-700 text-sm">측정한 자료에서 어떤 규칙성을 찾았는지 확인해 보세요.</p>
    </header>
    <section className="bg-white rounded-2xl p-4 md:p-5 space-y-3">
      <h3 className="font-bold">실험 요약</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
        <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">운동 유형</p><p className="font-semibold text-sm">{isSlope ? '경사면에서의 운동' : is2D ? '수평으로 던진 운동' : '자유 낙하'}</p></div>
        <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">분석 수준</p><p className="font-semibold text-sm">{isBasic ? '기본 탐구' : '심화 탐구'}</p></div>
        <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">분석 자료</p><p className="font-semibold text-sm">{analysis.dataVersion === 'raw' ? '원본 좌표' : '보정 후보 좌표'}</p></div>
        <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">시점 간격</p><p className="font-semibold text-sm">{analysis.intervalSeconds.toFixed(1)}초</p></div>
      </div>
      <details className="text-sm text-gray-600 border rounded-lg p-3">
        <summary className="cursor-pointer font-semibold">측정 정보 더 보기</summary>
        <div className="mt-2 space-y-1">
          <p>분석한 프레임 {capture.processedFrames}개 · 물체 검출 {capture.detectedFrames}개 · 평균 처리 시간 {formatNumber(capture.averageProcessingMs)}ms</p>
          <p>보정한 점 {analysis.correctedCount}개 · 물체를 찾지 못한 프레임 {capture.missedFrames}개</p>
          <p>추적 종료: {({manual:'직접 종료', segment_end:'선택한 구간 종료', video_end:'영상 종료', tracking_lost:'물체를 놓쳐 중단', limit:'최대 시간 도달'} as const)[capture.stopReason]}</p>
          {capture.inputType === 'file' && <p>분석 구간: {capture.selectedStartSeconds.toFixed(2)}~{capture.selectedEndSeconds?.toFixed(2)}초</p>}
          <p>물체 검출 횟수는 올바르게 추적한 횟수와 달라요. 보정 점의 수가 정확도 향상을 뜻하지도 않아요.</p>
        </div>
      </details>
      {capture.stopReason === 'tracking_lost' && <p className="text-sm text-amber-800">물체를 놓쳐 분석을 중단했어요. 결과는 중단 전 움직임만 포함해요.</p>}
    </section>
    <section className="bg-white rounded-2xl p-4 md:p-5 space-y-3">
      <h3 className="font-bold">{isBasic ? '이동 거리 관찰 결과' : '내 계산과 영상 분석값 비교'}</h3>
      <div className="overflow-x-auto"><table className="min-w-[600px] w-full text-sm text-center border-collapse">
        {isBasic ? <>
          <thead><tr className="bg-blue-50">
            <th className="p-2 border">시간(s)</th>
            {is2D && <th className="p-2 border">출발점부터 수평 이동({unit})</th>}
            <th className="p-2 border">{isSlope ? `출발점부터 경사면 이동(${unit})` : `출발점부터 아래로 이동(${unit})`}</th>
            {is2D && <th className="p-2 border">직전 출발점부터 수평 이동({unit})</th>}
            <th className="p-2 border">{isSlope ? `이번 구간 경사면 이동(${unit})` : `이번 구간 아래로 이동(${unit})`}</th>
          </tr></thead>
          <tbody>{visibleRows.map((row, i) => <tr key={i} className={row.status === 'missing' ? 'bg-amber-50' : ''}>
            <td className="border p-2">{row.time.toFixed(2)}</td>
            {is2D && <td className="border p-2">{formatNumber(row.x)}</td>}
            <td className="border p-2">{formatNumber(isSlope ? row.s : row.y)}</td>
            {is2D && <td className="border p-2">{formatNumber(row.deltaX)}</td>}
            <td className="border p-2">{formatNumber(isSlope ? row.deltaS : row.deltaY)}</td>
          </tr>)}</tbody>
        </> : <>
          <thead><tr className="bg-blue-50">
            <th className="border p-2">시간(s)</th>
            {is2D && <><th className="border p-2">수평 계산</th><th className="border p-2">수평 분석값</th><th className="border p-2">비교</th></>}
            <th className="border p-2">{isSlope ? '경사면 속도 계산' : '연직 계산'}</th><th className="border p-2">{isSlope ? '경사면 분석값' : '연직 분석값'}</th><th className="border p-2">비교</th>
            {isSlope && <><th className="border p-2">가속도 계산</th><th className="border p-2">가속도 분석값</th><th className="border p-2">비교</th></>}
          </tr></thead>
          <tbody>{visibleRows.map((row, i) => <tr key={i}>
            <td className="border p-2">{row.time.toFixed(2)}</td>
            {is2D && <>
              <td className="border p-2">{analysis.answers[`${i}-vx`] || '—'}</td>
              <td className="border p-2">{formatNumber(row.vx)}</td>
              <td className="border p-2">{compare(analysis.answers[`${i}-vx`], row.vx)}</td>
            </>}
            <td className="border p-2">{analysis.answers[`${i}-${isSlope ? 'vs' : 'vy'}`] || '—'}</td>
            <td className="border p-2">{formatNumber(isSlope ? row.vs : row.vy)}</td>
            <td className="border p-2">{compare(analysis.answers[`${i}-${isSlope ? 'vs' : 'vy'}`], isSlope ? row.vs : row.vy)}</td>
            {isSlope && <>
              <td className="border p-2">{analysis.answers[`${i}-a`] || '—'}</td>
              <td className="border p-2">{formatNumber(row.a)}</td>
              <td className="border p-2">{compare(analysis.answers[`${i}-a`], row.a)}</td>
            </>}
          </tr>)}</tbody>
        </>}
      </table></div>
      {analysis.rows.length > 8 && <button type="button" onClick={() => setShowFullTable(v => !v)} className="text-sm text-blue-700 underline">{showFullTable ? "처음 8개 시점만 보기" : "나머지 시점도 보기"}</button>}
      <p className="text-xs text-gray-600">{isBasic ? '실험 영상의 움직임을 정리한 표예요. 측정값이 없으면 —로 표시해요.' : '분석값은 영상에서 계산한 참고값이에요. 실제 속도를 별도 장비로 측정한 정답은 아니에요.'}</p>
    </section>
    <section className="bg-white rounded-2xl p-4 md:p-5 space-y-3">
      <h3 className="font-bold">{isBasic ? '나의 관찰과 운동 원리' : '나의 계산과 운동 원리'}</h3>
      <div className="rounded-xl bg-gray-50 p-4 space-y-2 text-sm">
        <p>{isBasic
          ? (isSlope ? '경사면에서 같은 시간 동안 이동한 거리' : '같은 시간 동안 아래쪽으로 이동한 거리')
          : (isSlope ? '경사면 방향의 평균 속도 변화' : '연직 방향의 평균 속도 변화')}: <strong>{LABEL[analysis.observation]}</strong></p>
        {is2D && <p>{isBasic ? '같은 시간 동안 수평으로 이동한 거리' : '수평 방향의 평균 속도 변화'}: <strong>{LABEL[analysis.horizontalObservation]}</strong></p>}
        <p>내가 작성한 해석: <strong className="font-medium">{analysis.explanation.trim() || '미작성'}</strong></p>
      </div>
      <div className="rounded-xl bg-indigo-50 p-4 space-y-2 text-sm text-indigo-950">
        <p className="font-bold">{isBasic ? '운동의 특징 확인' : '속도와 가속도 해석'}</p>
        {isBasic ? <>
          <p>{isSlope ? '경사면을 내려가는 물체는 중력의 영향을 받아 같은 시간 동안 더 먼 거리를 이동할 수 있어요.' : '자유 낙하하는 물체는 중력 때문에 아래쪽으로 점점 더 빠르게 움직여요.'}</p>
          {is2D && <p>수평으로 던진 물체는 공기 저항을 무시하면 수평 이동은 일정하고 아래쪽 이동은 점점 커져요.</p>}
        </> : <>
          <p>{isSlope ? '경사면에서 평균 속도가 시간에 따라 대체로 일정하게 증가하면 등가속도 운동의 특징을 보여요. 마찰이나 촬영 오차로 값이 달라질 수 있어요.' : '연직 방향의 평균 속도 증가는 중력에 의한 가속 운동과 관련돼요.'}</p>
          {is2D && <p>수평 방향의 평균 속도가 대체로 일정한지, 연직 방향의 평균 속도가 증가하는지 비교해 보세요.</p>}
          {isSlope && <p>측정 위치에 이차식을 맞춰 구한 경사면 방향 가속도 추정값: <strong>{formatNumber(analysis.fittedAcceleration)} {accelerationUnit}</strong>. 직접 측정한 중력 가속도는 아니에요.</p>}
        </>}
        <p className="text-xs">예상과 다른 값이 있다면 영상 속 물체 검출, 측정 구간, 카메라 각도를 확인해 보세요. 측정값을 정답에 맞춰 바꾸지는 않아요.</p>
      </div>
      {is2D && <p className="text-xs text-gray-500">현재는 한 물체를 분석해요. 자유 낙하하는 다른 공과 동시에 비교하는 기능은 포함하지 않았어요.</p>}
      {!analysis.metersPerPixel ?
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">기준 길이로 보정하지 않았으므로 단위가 px 및 px/s예요. 실제 길이와 속도를 측정했다고 표현하면 안 돼요.</p> :
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">길이 보정은 카메라가 고정되어 있고 기준자와 물체의 이동 평면이 동일할 때만 적절해요. 원근·렌즈 왜곡은 별도로 보정하지 않았어요.</p>}
    </section>
    <div className="flex flex-wrap gap-3 justify-center pb-3">
      <button type="button" onClick={onBack} className="bg-blue-600 text-white rounded-xl px-6 py-3 font-semibold">분석 화면으로 돌아가기</button>
      <button type="button" onClick={exportRows} className="bg-white border rounded-xl px-6 py-3 font-semibold">분석 결과 CSV 저장</button>
      <button type="button" onClick={onRestart} className="bg-gray-900 text-white rounded-xl px-7 py-3 font-bold">처음부터 다시 실험</button>
    </div>
  </div>;
}
