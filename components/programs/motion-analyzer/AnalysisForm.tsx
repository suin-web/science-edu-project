'use client';

import { useMemo, useState } from 'react';
import type { ChangeEvent, MouseEvent } from 'react';
import GraphCanvas from './GraphCanvas';
import { axisFromPoints, correctIsolatedSpikes, downloadCsv, estimateSlopeAcceleration, fitMotionPath, formatNumber, makeAnalysisRows, suggestedInterval } from './motionUtils';
import type { AnalysisMode, AnalysisResult, CaptureResult, DataVersion, MotionAxis, MotionType, Observation } from './motionUtils';

interface Props { capture: CaptureResult; onComplete: (result: AnalysisResult) => void; onRetry: () => void }
interface Point { x: number; y: number }
const INTERVALS = [0.1, 0.2, 0.5, 1];
const OBSERVATIONS: { value: Observation; label: string }[] = [
  { value: '', label: '선택해 주세요' },
  { value: 'INCREASE', label: '점차 증가한다' },
  { value: 'SIMILAR', label: '대체로 비슷하다' },
  { value: 'DECREASE', label: '점차 감소한다' },
  { value: 'UNCLEAR', label: '자료로 판단하기 어렵다' },
];

export default function AnalysisForm({ capture, onComplete, onRetry }: Props) {
  const [motion, setMotion] = useState<MotionType | null>(null);
  const [mode, setMode] = useState<AnalysisMode>('BASIC');
  const [interval, setIntervalSeconds] = useState(() => suggestedInterval(capture.durationSeconds));
  const [dataVersion, setDataVersion] = useState<DataVersion>('raw');
  const [showRaw, setShowRaw] = useState(true);
  const [showCorrected, setShowCorrected] = useState(true);
  const [showModel, setShowModel] = useState(false);
  const [showTrace, setShowTrace] = useState(true);
  const [showTimeLabels, setShowTimeLabels] = useState(true);
  const [referencePoints, setReferencePoints] = useState<Point[]>([]);
  const [slopePoints, setSlopePoints] = useState<Point[]>([]);
  const [pointTool, setPointTool] = useState<'reference' | 'slope' | null>(null);
  const [referenceMeters, setReferenceMeters] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  // 기본·심화 탐구의 답변을 따로 보관합니다. 탐구 수준을 바꿔도 이전 작성 내용을 유지합니다.
  const [basicObservation, setBasicObservation] = useState<Observation>('');
  const [basicHorizontalObservation, setBasicHorizontalObservation] = useState<Observation>('');
  const [basicExplanation, setBasicExplanation] = useState('');
  const [advancedObservation, setAdvancedObservation] = useState<Observation>('');
  const [advancedHorizontalObservation, setAdvancedHorizontalObservation] = useState<Observation>('');
  const [advancedExplanation, setAdvancedExplanation] = useState('');
  const [showAllRows, setShowAllRows] = useState(false);
  const observation = mode === 'BASIC' ? basicObservation : advancedObservation;
  const horizontalObservation = mode === 'BASIC' ? basicHorizontalObservation : advancedHorizontalObservation;
  const explanation = mode === 'BASIC' ? basicExplanation : advancedExplanation;
  const setObservation = mode === 'BASIC' ? setBasicObservation : setAdvancedObservation;
  const setHorizontalObservation = mode === 'BASIC' ? setBasicHorizontalObservation : setAdvancedHorizontalObservation;
  const setExplanation = mode === 'BASIC' ? setBasicExplanation : setAdvancedExplanation;

  const correction = useMemo(() => correctIsolatedSpikes(capture.path), [capture.path]);
  const slopeAxis: MotionAxis | null = slopePoints.length === 2 ? axisFromPoints(slopePoints[0], slopePoints[1]) : null;
  const slopeAxisX = slopeAxis?.x ?? null, slopeAxisY = slopeAxis?.y ?? null;
  const axis = useMemo(() => slopeAxisX === null || slopeAxisY === null ? null : { x: slopeAxisX, y: slopeAxisY }, [slopeAxisX, slopeAxisY]);
  const modelPath = useMemo(() => fitMotionPath(correction.path, motion ?? 'HORIZONTAL_PROJECTILE', axis), [correction.path, motion, axis]);
  const chosenPath = dataVersion === 'raw' ? capture.path : correction.path;
  const referencePixels = referencePoints.length === 2
    ? Math.hypot(referencePoints[1].x - referencePoints[0].x, referencePoints[1].y - referencePoints[0].y) : null;
  const meters = Number(referenceMeters);
  const metersPerPixel = referencePixels && referencePixels > 1 && referenceMeters.trim() && Number.isFinite(meters) && meters > 0
    ? meters / referencePixels : null;
  const distanceUnit = metersPerPixel ? (mode === 'BASIC' ? 'cm' : 'm') : 'px';
  const velocityUnit = metersPerPixel ? (mode === 'BASIC' ? 'cm/s' : 'm/s') : 'px/s';
  const accelerationUnit = metersPerPixel ? (mode === 'BASIC' ? 'cm/s²' : 'm/s²') : 'px/s²';
  const displayScale = metersPerPixel ? (mode === 'BASIC' ? metersPerPixel * 100 : metersPerPixel) : null;
  const rawRows = useMemo(() => makeAnalysisRows(capture.path, interval, displayScale, 26, undefined, axis), [capture.path, interval, displayScale, axis]);
  const correctedRows = useMemo(() => makeAnalysisRows(correction.path, interval, displayScale, 26, undefined, axis), [correction.path, interval, displayScale, axis]);
  const modelRows = useMemo(() => makeAnalysisRows(modelPath, interval, displayScale, 26, capture.path[0], axis), [modelPath, interval, displayScale, capture.path, axis]);
  const rows = dataVersion === 'raw' ? rawRows : correctedRows;
  const overlayRows = makeAnalysisRows(chosenPath, interval, null, 26, undefined, axis);
  const fittedAcceleration = motion === 'INCLINED_PLANE' ? estimateSlopeAcceleration(chosenPath, axis, displayScale) : null;
  const maxDuration = (26 - 1) * interval;
  const truncated = capture.durationSeconds > maxDuration + interval * 0.5;
  const missingCount = rows.filter(r => r.status === 'missing').length;
  const tableRows = mode === 'ADVANCED' && !showAllRows ? rows.slice(0, 8) : rows;
  const timeBetween = (i: number) => i > 0 && rows[i].actualTime != null && rows[i-1].actualTime != null && rows[i].actualTime! - rows[i-1].actualTime! > 1e-5
    ? rows[i].actualTime! - rows[i-1].actualTime! : null;

  const handleReferenceClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!pointTool) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = Math.max(0, Math.min(capture.width, (event.clientX - bounds.left) / bounds.width * capture.width));
    const y = Math.max(0, Math.min(capture.height, (event.clientY - bounds.top) / bounds.height * capture.height));
    if (pointTool === 'slope') {
      setSlopePoints(p => p.length >= 2 ? [{ x, y }] : [...p, { x, y }]);
      if (slopePoints.length === 1) setPointTool(null);
    } else {
      setReferencePoints(p => p.length >= 2 ? [{ x, y }] : [...p, { x, y }]);
      if (referencePoints.length === 1) setPointTool(null);
    }
  };
  const exportData = () => {
    downloadCsv('motion-raw-corrected.csv', [
      ['time_s', 'raw_x_px', 'raw_y_px', 'corrected_x_px', 'corrected_y_px', 'isolated_spike_corrected'],
      ...capture.path.map((p, i) => [
        p.time.toFixed(5), p.x.toFixed(3), p.y.toFixed(3),
        correction.path[i].x.toFixed(3), correction.path[i].y.toFixed(3),
        correction.changedIndices.includes(i) ? 'yes' : 'no',
      ]),
    ]);
  };
  const complete = () => {
    if (!motion) return;
    onComplete({
      motion, mode, dataVersion, intervalSeconds: interval,
      metersPerPixel: metersPerPixel ?? null,
      referencePixels, referenceMeters: metersPerPixel ? meters : null,
      rows, answers, observation, horizontalObservation, explanation,
      correctedCount: correction.changedIndices.length,
      slopeAxis: motion === 'INCLINED_PLANE' ? axis : null,
      fittedAcceleration,
    });
  };
  const graphProps = {
    rawRows, correctedRows, modelRows,
    showRaw, showCorrected, showModel,
    motion: motion ?? 'FREE_FALL' as MotionType,
  };

  return <div className="space-y-6 text-gray-900">
    <header className="text-center space-y-2">
      <h2 className="text-2xl font-bold">2. 운동 결과 분석</h2>
      <p className="text-sm text-gray-600">궤적을 살펴보고 운동을 선택한 다음 결과를 해석해 보세요.</p>
    </header>

    <section className="bg-white rounded-2xl p-4 md:p-5 space-y-3">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h3 className="font-bold">운동 경로 확인</h3>
        <button type="button" onClick={exportData} className="text-sm border rounded-lg px-3 py-2 hover:bg-gray-50">측정 좌표 저장</button>
      </div>
      <div className={`relative w-full rounded-xl border overflow-hidden border-gray-200 ${pointTool ? "cursor-crosshair" : ""}`} onClick={handleReferenceClick} title={pointTool === 'reference' ? '기준 길이의 양 끝점을 차례로 클릭' : pointTool === 'slope' ? '경사면 위쪽과 아래쪽의 두 지점을 순서대로 클릭' : '운동 경로 확인'}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={capture.snapshot} alt="추적한 영상의 마지막 장면" className="block w-full h-auto" />
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox={`0 0 ${capture.width} ${capture.height}`} preserveAspectRatio="none">
          {showTrace && showRaw && <polyline fill="none" stroke="#ef4444" strokeWidth="2.2" points={capture.path.map(p => `${p.x},${p.y}`).join(' ')} />}
          {showTrace && showCorrected && <polyline fill="none" stroke="#06b6d4" strokeDasharray="5 3" strokeWidth="2" points={correction.path.map(p => `${p.x},${p.y}`).join(' ')} />}
          {showTrace && showModel && modelPath.length > 0 && <polyline fill="none" stroke="#22c55e" strokeWidth="2" strokeDasharray="7 4" points={modelPath.map(p => `${p.x},${p.y}`).join(' ')} />}
          {showTrace && overlayRows.filter(r => r.status === 'measured').map((row, i) => {
            // 표본 행의 변위는 출발점 기준이므로 절대 영상 좌표로 복원합니다.
            const x = capture.path[0].x + (row.x ?? 0), y = capture.path[0].y + (row.y ?? 0);
            return <circle key={i} cx={x} cy={y} r="4" fill="#facc15" stroke="#78350f" />;
          })}
          {showTrace && showTimeLabels && overlayRows.filter(r => r.status === 'measured').map((row, i) => {
            const x = capture.path[0].x + (row.x ?? 0), y = capture.path[0].y + (row.y ?? 0);
            return <text key={`time-${i}`} x={Math.min(capture.width - 50, Math.max(3, x + 7))} y={Math.min(capture.height - 3, Math.max(14, y - 7))}
              fontSize="12" stroke="#111827" strokeWidth="2.7" paintOrder="stroke" fill="white" fontWeight="bold">{row.time.toFixed(2)}s</text>;
          })}
          {slopePoints.length === 2 && <line x1={slopePoints[0].x} y1={slopePoints[0].y} x2={slopePoints[1].x} y2={slopePoints[1].y} stroke="#7c3aed" strokeWidth="3" />}
          {slopePoints.map((p, i) => <circle key={`slope-${i}`} cx={p.x} cy={p.y} r="5" fill="#7c3aed" stroke="white" strokeWidth="2" />)}
          {referencePoints.length === 2 && <line x1={referencePoints[0].x} y1={referencePoints[0].y} x2={referencePoints[1].x} y2={referencePoints[1].y} stroke="#16a34a" strokeWidth="3" />}
          {referencePoints.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="5" fill="#16a34a" stroke="white" strokeWidth="2" />)}
        </svg>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <label className="flex items-center gap-1"><input type="checkbox" checked={showTrace} onChange={(e: ChangeEvent<HTMLInputElement>) => setShowTrace(e.target.checked)} /> 궤적 표시</label>
        <label className="flex items-center gap-1"><input type="checkbox" checked={showTimeLabels} onChange={(e: ChangeEvent<HTMLInputElement>) => setShowTimeLabels(e.target.checked)} /> 시각 표시</label>
      </div>
      <p className="text-xs text-gray-600">빨간색은 추적한 경로예요. 영상 위에 이전 시점의 위치를 함께 보여 줍니다.</p>
    </section>

    <section className="bg-white rounded-2xl p-4 md:p-5 space-y-3">
      <h3 className="font-bold">어떤 운동인가요?</h3>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => {setMotion('FREE_FALL'); setPointTool(null);}} className={`px-4 py-3 border rounded-xl font-semibold ${motion === 'FREE_FALL' ? 'bg-blue-600 text-white' : 'bg-white'}`}>자유 낙하 운동</button>
        <button type="button" onClick={() => {setMotion('HORIZONTAL_PROJECTILE'); setPointTool(null);}} className={`px-4 py-3 border rounded-xl font-semibold ${motion === 'HORIZONTAL_PROJECTILE' ? 'bg-blue-600 text-white' : 'bg-white'}`}>수평으로 던진 물체의 운동</button>
        <button type="button" onClick={() => { setMotion('INCLINED_PLANE'); setPointTool('slope'); }} className={`px-4 py-3 border rounded-xl font-semibold ${motion === 'INCLINED_PLANE' ? 'bg-blue-600 text-white' : 'bg-white'}`}>경사면에서의 운동</button>
      </div>

      {motion === 'INCLINED_PLANE' && <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 text-sm space-y-2">
        <p className="font-semibold">경사면 방향 지정</p>
        <p>위 영상에서 경사면의 <strong>위쪽 → 아래쪽</strong> 순서로 두 지점을 클릭하세요. 그 방향의 변위를 계산합니다.</p>
        <button type="button" onClick={() => { setPointTool('slope'); setSlopePoints([]); }} className="border border-violet-400 bg-white rounded-lg px-3 py-2">경사면 방향 다시 지정</button>
        <p>{axis ? '경사면 방향이 설정됐어요.' : `${slopePoints.length}/2점 선택됨. 위 영상에서 클릭하세요.`}</p>
      </div>}
    </section>

    {motion && <>
      <section className="bg-white rounded-2xl p-4 md:p-5 space-y-3">
        <h3 className="font-bold">탐구 방법</h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <button type="button" onClick={() => setMode('BASIC')} className={`flex-1 px-4 py-3 rounded-xl border font-semibold ${mode === 'BASIC' ? 'bg-blue-600 text-white' : 'bg-gray-50'}`}>기본 탐구: 이동 거리 관찰</button>
          <button type="button" onClick={() => setMode('ADVANCED')} className={`flex-1 px-4 py-3 rounded-xl border font-semibold ${mode === 'ADVANCED' ? 'bg-blue-600 text-white' : 'bg-gray-50'}`}>심화 탐구: 속도·가속도 계산</button>
        </div>
        <p className="text-sm text-gray-600">{motion === 'INCLINED_PLANE' ? (mode === 'BASIC' ? '과학탐구실험1: 경사면에서 같은 시간 동안의 이동 거리 변화를 분석해요.' : '물리학: 경사면 방향의 구간 평균 속도와 가속도를 분석해요.') : mode === 'BASIC' ? '통합과학1: 같은 시간 동안 이동한 거리의 변화와 중력의 작용을 설명하는 활동이에요.' : '물리학·역학과 에너지 확장: 프레임 좌표로 구간 평균 속도를 계산하고 변화 양상을 해석해요.'}</p>
        {motion === 'HORIZONTAL_PROJECTILE' && <p className="text-sm bg-amber-50 p-3 rounded-lg text-amber-900">교과서의 '동시에 출발한 두 공 A/B의 연직 이동 비교'를 완전히 재현하려면 두 물체의 궤적을 같은 시간축에 맞춰 측정해야 해요. 현재는 한 공의 수평·연직 변화만 분석합니다.</p>}
      </section>
    <details className="bg-white rounded-2xl p-4 md:p-5 space-y-3">
      <summary className="cursor-pointer font-bold">원본·보정 데이터 비교 (선택)</summary>
      <p className="text-sm text-gray-600">잘못 인식된 것으로 의심되는 점은 따로 표시하고, 원본 측정값은 보존해요.</p>
      <p className="text-sm rounded-lg bg-blue-50 p-3">검토가 필요한 점: <strong>{correction.changedIndices.length}개</strong> / 전체 {capture.path.length}개. {correction.changedIndices.length === 0 && '별도로 보정한 점이 없어요.'}</p>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={showRaw} onChange={(e: ChangeEvent<HTMLInputElement>) => setShowRaw(e.target.checked)}/>원본 보기</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={showCorrected} onChange={(e: ChangeEvent<HTMLInputElement>) => setShowCorrected(e.target.checked)}/>보정 보기</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={showModel} onChange={(e: ChangeEvent<HTMLInputElement>) => setShowModel(e.target.checked)}/>모델 곡선 보기</label>
      </div>
      <fieldset className="flex flex-wrap gap-3 items-center text-sm">
        <legend className="font-semibold mb-2">계산에 사용할 자료</legend>
        <label className="flex items-center gap-2"><input type="radio" name="version" checked={dataVersion === 'raw'} onChange={() => setDataVersion('raw')} />원본 측정</label>
        <label className="flex items-center gap-2"><input type="radio" name="version" checked={dataVersion === 'corrected'} onChange={() => setDataVersion('corrected')} />보정값</label>
      </fieldset>
      <p className="text-xs text-gray-600">모델 적합 곡선은 측정값을 수학적으로 근사한 참고선이며, 실제 측정값이나 이론적 정답이 아니에요.</p>
    </details>

    <section className="bg-white rounded-2xl p-4 md:p-5 space-y-3">
      <h3 className="font-bold">위치 표시 간격</h3>
      <label className="flex items-center gap-3 text-sm">표시 간격
        <select value={interval} onChange={(e: ChangeEvent<HTMLSelectElement>) => setIntervalSeconds(Number(e.target.value))} className="border rounded-lg px-3 py-2">
          {INTERVALS.map(v => <option key={v} value={v}>{v.toFixed(1)}초</option>)}
        </select>
      </label>
      <p className="text-sm text-gray-600">설정한 시점과 가장 가까운 실제 화면을 사용해요. 해당 시점에 자료가 없으면 비워 둡니다.</p>
      {missingCount > 0 && <p className="text-sm text-amber-800">선택한 자료에서 측정이 없는 시점 {missingCount}개. 정확한 비교를 위해 시간 간격을 늘리거나 영상을 다시 측정해 보세요.</p>}
      {truncated && <p className="text-sm text-amber-800">화면을 간결하게 하기 위해 최대 26시점만 표시해요. 전체 영상 좌표는 CSV로 저장할 수 있어요. 시간 간격을 늘리면 더 긴 구간을 비교할 수 있어요.</p>}
    </section>

    <details className="bg-white rounded-2xl p-4 md:p-5 space-y-3">
      <summary className="cursor-pointer font-bold">실제 거리로 바꾸기 (선택)</summary>
      <button type="button" onClick={() => { setPointTool('reference'); setReferencePoints([]); }} className={`border px-3 py-2 rounded-lg text-sm ${pointTool === 'reference' ? 'bg-blue-100 border-blue-500' : 'bg-gray-50'}`}>위 영상에서 기준 길이 두 점 지정</button>
      <p className="text-xs text-gray-600">영상 클릭 모드: {pointTool === 'reference' ? '기준 길이' : pointTool === 'slope' ? '경사면 방향' : '선택 없음'}</p>
      <p className="text-sm text-gray-600">같은 촬영 평면에 놓인 자 등의 기준 길이가 있다면 위 영상에서 양끝을 클릭하고 실제 길이를 입력해요.</p>
      <div className="flex flex-wrap gap-3 items-center text-sm">
        <span>영상 기준 거리 <strong>{formatNumber(referencePixels)}px</strong></span>
        <label>실제 길이(m) <input type="number" step="any" min="0" value={referenceMeters} onChange={(e: ChangeEvent<HTMLInputElement>) => setReferenceMeters(e.target.value)} className="w-24 border rounded-lg p-2 ml-1" placeholder="0.5" /></label>
        <button type="button" onClick={() => { setReferencePoints([]); setReferenceMeters(''); }} className="border rounded-lg px-3 py-2">다시 선택</button>
      </div>
      <p className={`text-sm ${metersPerPixel ? 'text-green-700' : 'text-amber-800'}`}>{metersPerPixel ? `1px = ${metersPerPixel.toFixed(6)}m로 변환함. 카메라가 고정되고 측정 평면이 같아야 해요.` : '지금은 픽셀(px) 단위로 표시해요.'}</p>
    </details>

      <section className="bg-white rounded-2xl p-4 md:p-5 space-y-2">
        <h3 className="font-bold">{motion === 'INCLINED_PLANE' ? '시간에 따른 경사면 방향 변위' : '시간에 따른 위치(출발점 기준 변위)'}</h3>
        <GraphCanvas {...graphProps} graph="position" unit={distanceUnit} />
        <p className="text-xs text-gray-600">{motion === 'INCLINED_PLANE' ? '경사면 위쪽에서 아래쪽으로 지정한 방향이 양(+)의 변위입니다.' : '오른쪽을 +x, 아래쪽을 +y로 정했습니다.'} 그래프의 점은 영상에서 관측된 시점에 가까운 프레임이므로 정확히 같은 시각은 아닐 수 있어요.</p>
      </section>
      {mode === 'ADVANCED' && <section className="bg-white rounded-2xl p-4 md:p-5 space-y-2">
        <h3 className="font-bold">{motion === 'INCLINED_PLANE' ? '경사면 방향 구간 평균 속도' : '시간에 따른 구간 평균 속도'}</h3>
        <GraphCanvas {...graphProps} graph="velocity" unit={velocityUnit} showModel={false} />
        <p className="text-xs text-gray-600">연속한 두 표본의 위치 차이를 실제 프레임 시간 차이로 나눈 값이에요. 순간속도나 실제 중력 가속도 측정값이 아니에요.</p>
      </section>}
      {mode === 'ADVANCED' && motion === 'INCLINED_PLANE' && <section className="bg-white rounded-2xl p-4 md:p-5 space-y-2">
        <h3 className="font-bold">구간별 평균 가속도</h3>
        <GraphCanvas {...graphProps} graph="acceleration" unit={accelerationUnit} showModel={false} />
        <p className="text-sm text-gray-600">위치 자료에 이차식을 적합한 가속도 추정값: {formatNumber(fittedAcceleration)} {accelerationUnit}. 이 값은 실제 중력가속도의 독립적인 측정값이 아니에요.</p>
        <p className="text-xs text-gray-600">가속도는 연속 구간의 평균 속도 차이에서 계산하므로 위치 오차가 증폭될 수 있어요.</p>
      </section>}
      <section className="bg-white rounded-2xl p-4 md:p-5 space-y-3">
        <h3 className="font-bold">{mode === 'BASIC' ? '실험 결과표' : '속도 계산표'}</h3>
        <p className="text-sm text-gray-600">{mode === 'BASIC'
          ? '출발점부터 이동한 거리와, 같은 시간 동안 새로 이동한 거리를 비교해 보세요.'
          : '이번 구간의 이동 거리와 걸린 시간으로 평균 속도를 계산하세요.'}</p>
        <div className="overflow-x-auto"><table className="w-full text-center text-sm border-collapse min-w-[620px]">
          <thead><tr className="bg-blue-50">
            <th className="border p-2">시간(s)</th>
            {mode === 'ADVANCED' && <th className="border p-2">걸린 시간(s)</th>}
            {mode === 'BASIC' && motion === 'HORIZONTAL_PROJECTILE' && <th className="border p-2">출발점부터 수평 이동({distanceUnit})</th>}
            {mode === 'BASIC' && <th className="border p-2">{motion === 'INCLINED_PLANE' ? `출발점부터 경사면 이동(${distanceUnit})` : `출발점부터 아래로 이동(${distanceUnit})`}</th>}
            {motion === 'HORIZONTAL_PROJECTILE' && <th className="border p-2">이번 구간 수평 이동({distanceUnit})</th>}
            <th className="border p-2">{motion === 'INCLINED_PLANE' ? `이번 구간 경사면 이동(${distanceUnit})` : `이번 구간 아래로 이동(${distanceUnit})`}</th>
            {mode === 'ADVANCED' && <>
              {motion === 'HORIZONTAL_PROJECTILE' && <th className="border p-2">평균 수평 속도({velocityUnit})</th>}
              <th className="border p-2">{motion === 'INCLINED_PLANE' ? `경사면 평균 속도(${velocityUnit})` : `평균 연직 속도(${velocityUnit})`}</th>
              {motion === 'INCLINED_PLANE' && <th className="border p-2">평균 가속도({accelerationUnit})</th>}
            </>}
          </tr></thead>
          <tbody>{tableRows.map((row, i) => <tr key={i} className={row.status === 'missing' ? 'bg-amber-50' : ''}>
            <td className="border p-2">{row.time.toFixed(2)}{row.actualTime != null && <div className="text-[10px] text-gray-500">실제 {row.actualTime.toFixed(3)}s</div>}</td>
            {mode === 'ADVANCED' && <td className="border p-2">{formatNumber(timeBetween(i),3)}</td>}
            {mode === 'BASIC' && motion === 'HORIZONTAL_PROJECTILE' && <td className="border p-2">{formatNumber(row.x)}</td>}
            {mode === 'BASIC' && <td className="border p-2">{formatNumber(motion === 'INCLINED_PLANE' ? row.s : row.y)}</td>}
            {motion === 'HORIZONTAL_PROJECTILE' && <td className="border p-2">{formatNumber(row.deltaX)}</td>}
            <td className="border p-2">{formatNumber(motion === 'INCLINED_PLANE' ? row.deltaS : row.deltaY)}</td>
            {mode === 'ADVANCED' && <>
              {motion === 'HORIZONTAL_PROJECTILE' && <td className="border p-2">{i === 0 || row.vx === null ? '—' : <input className="w-24 border rounded-md p-2 text-center bg-blue-50" aria-label={`${i}번째 수평 평균속도`} type="number" step="any" placeholder="계산값" value={answers[`${i}-vx`] ?? ''} onChange={(e: ChangeEvent<HTMLInputElement>) => setAnswers(v => ({ ...v, [`${i}-vx`]: e.target.value }))}/>}</td>}
              <td className="border p-2">{i === 0 || (motion === 'INCLINED_PLANE' ? row.vs : row.vy) === null ? '—' : <input className="w-24 border rounded-md p-2 text-center bg-blue-50" aria-label={`${i}번째 평균속도`} type="number" step="any" placeholder="계산값" value={answers[`${i}-${motion === 'INCLINED_PLANE' ? 'vs' : 'vy'}`] ?? ''} onChange={(e: ChangeEvent<HTMLInputElement>) => setAnswers(v => ({ ...v, [`${i}-${motion === 'INCLINED_PLANE' ? 'vs' : 'vy'}`]: e.target.value }))}/>}</td>
              {motion === 'INCLINED_PLANE' && <td className="border p-2">{row.a === null ? '—' : <input className="w-24 border rounded-md p-2 text-center bg-blue-50" aria-label={`${i}번째 평균가속도`} type="number" step="any" placeholder="계산값" value={answers[`${i}-a`] ?? ''} onChange={(e: ChangeEvent<HTMLInputElement>) => setAnswers(v => ({ ...v, [`${i}-a`]: e.target.value }))}/>}</td>}
            </>}
          </tr>)}</tbody>
        </table></div>
        <p className="text-xs text-gray-600">'이번 구간'은 바로 앞의 시점부터 현재 시점까지예요. 값이 음수라면 반대 방향으로 움직인 거예요. 측정하지 못한 값은 —로 표시해요.</p>
        {mode === 'ADVANCED' && <>
          <p className="text-xs text-gray-600">평균 속도 = 이번 구간 이동 거리 ÷ 걸린 시간. 경사면 평균 가속도는 연속한 두 구간의 평균 속도 차이를 두 구간의 중간 시각 차이로 나누어 구해요.</p>
          {rows.length > 8 && <button type="button" onClick={() => setShowAllRows(v => !v)} className="text-sm underline text-blue-700">{showAllRows ? '대표 8개 시점만 보기' : `나머지 ${rows.length-8}개 시점도 계산하기`}</button>}
        </>}
      </section>
      <section className="bg-white rounded-2xl p-4 md:p-5 space-y-3">
        <h3 className="font-bold">{mode === 'BASIC' ? '관찰한 운동 설명하기' : '계산 결과 해석하기'}</h3>
        <label className="block text-sm font-semibold">{mode === 'BASIC'
          ? `같은 시간 동안 ${motion === 'INCLINED_PLANE' ? '경사면을 따라' : '아래쪽으로'} 이동한 거리는 어떻게 변했나요?`
          : `시간에 따라 ${motion === 'INCLINED_PLANE' ? '경사면 방향' : '연직 방향'} 평균 속도는 어떻게 변했나요?`}
          <select className="block mt-2 w-full max-w-sm border rounded-lg p-2 font-normal" value={observation} onChange={(e: ChangeEvent<HTMLSelectElement>) => setObservation(e.target.value as Observation)}>{OBSERVATIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        {motion === 'HORIZONTAL_PROJECTILE' && <label className="block text-sm font-semibold">{mode === 'BASIC'
          ? '같은 시간 동안 수평으로 이동한 거리는 어떻게 변했나요?'
          : '시간에 따라 평균 수평 속도는 어떻게 변했나요?'}
          <select className="block mt-2 w-full max-w-sm border rounded-lg p-2 font-normal" value={horizontalObservation} onChange={(e: ChangeEvent<HTMLSelectElement>) => setHorizontalObservation(e.target.value as Observation)}>{OBSERVATIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>}
        <label className="block text-sm font-semibold">{mode === 'BASIC' ? '이런 움직임이 나타난 이유는 무엇일까요?' : '계산값과 그래프에서 찾은 운동의 특징을 설명해 보세요.'}
          <textarea className="mt-2 w-full border rounded-lg p-3 font-normal" rows={3} value={explanation} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setExplanation(e.target.value)} placeholder={mode === 'BASIC' ? '예: 중력이 아래쪽으로 작용해서...' : '예: 속도는 점점 커지고 가속도는 대체로 일정해요.'} />
        </label>
      </section>
    </>}
    <div className="flex flex-wrap justify-center gap-3 pb-3">
      <button type="button" onClick={onRetry} className="px-5 py-3 bg-gray-200 rounded-xl font-semibold">영상 다시 측정</button>
      <button type="button" disabled={!motion || (motion === 'INCLINED_PLANE' && !axis)} onClick={complete} className="px-7 py-3 bg-indigo-600 disabled:bg-gray-300 text-white rounded-xl font-bold">분석 완료 및 해석 확인</button>
    </div>
  </div>;
}
