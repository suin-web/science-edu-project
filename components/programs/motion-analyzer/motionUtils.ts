/** 운동 상태 실험 도우미의 공통 데이터와 순수 계산 함수. 영상 처리 픽셀 기준 좌표. */
export interface PathPoint {
  x: number;
  y: number;
  time: number; // 첫 검출 지점부터 경과한 초
}
export interface CaptureResult {
  path: PathPoint[];
  width: number;
  height: number;
  snapshot: string;
  inputType: 'camera' | 'file';
  processedFrames: number;
  detectedFrames: number;
  averageProcessingMs: number;
  durationSeconds: number;
  selectedStartSeconds: number;
  selectedEndSeconds: number | null;
  stopReason: 'manual' | 'segment_end' | 'video_end' | 'tracking_lost' | 'limit';
  missedFrames: number;
}
export type MotionType = 'FREE_FALL' | 'HORIZONTAL_PROJECTILE' | 'INCLINED_PLANE';
export interface MotionAxis { x: number; y: number } // 경사면 아래쪽을 향하는 단위벡터
export type AnalysisMode = 'BASIC' | 'ADVANCED';
export type DataVersion = 'raw' | 'corrected';
export type Observation = 'INCREASE' | 'SIMILAR' | 'DECREASE' | 'UNCLEAR' | '';
export interface AnalysisRow {
  time: number; // 표에 쓰는 목표 시점
  actualTime: number | null; // 목표 시점 근처에서 실제로 검출한 프레임의 시각
  x: number | null; // 처음 지점 대비 수평 변위
  y: number | null; // 처음 지점 대비 아래방향 연직 변위
  deltaX: number | null; // 직전 표본 구간의 수평 변위
  deltaY: number | null; // 직전 표본 구간의 연직 변위
  vx: number | null; // 실제 시각 차이로 계산한 구간 평균 수평 속도
  vy: number | null; // 실제 시각 차이로 계산한 구간 평균 연직 속도
  s: number | null; // 경사면을 따른 변위
  deltaS: number | null;
  vs: number | null; // 경사면을 따른 구간 평균속도
  a: number | null; // 인접 구간 평균속도 차이로 추정한 가속도
  status: 'measured' | 'missing' | 'model';
}
export interface AnalysisResult {
  motion: MotionType;
  mode: AnalysisMode;
  dataVersion: DataVersion;
  intervalSeconds: number;
  metersPerPixel: number | null;
  referencePixels: number | null;
  referenceMeters: number | null;
  rows: AnalysisRow[];
  answers: Record<string, string>;
  observation: Observation;
  horizontalObservation: Observation;
  explanation: string;
  correctedCount: number;
  slopeAxis: MotionAxis | null;
  fittedAcceleration: number | null;
}
export interface CorrectedPath {
  path: PathPoint[];
  changedIndices: number[];
}
/**
 * 단 한 프레임만 갑자기 튄 좌표가 있고, 그 전후에 연속된 검출이 있을 때만 대체.
 * 신뢰성 있는 '정답 보정'이 아니며 원본 배열은 변경하지 않습니다.
 * 끊김/가림이 지속되거나 실제 급격한 운동에는 사용하지 않습니다.
 */
export function correctIsolatedSpikes(path: PathPoint[]): CorrectedPath {
  const output = path.map(p => ({ ...p }));
  const changedIndices: number[] = [];
  for (let i = 1; i + 1 < path.length; i++) {
    const before = path[i - 1], current = path[i], after = path[i + 1];
    const dt = after.time - before.time;
    if (dt <= 0 || current.time <= before.time || current.time >= after.time ||
        current.time - before.time > 0.12 || after.time - current.time > 0.12) continue;
    const ratio = (current.time - before.time) / dt;
    const x = before.x + ratio * (after.x - before.x);
    const y = before.y + ratio * (after.y - before.y);
    const residual = Math.hypot(current.x - x, current.y - y);
    const neighbourDistance = Math.hypot(after.x - before.x, after.y - before.y);
    if (residual > Math.max(12, 1.5 * neighbourDistance + 6)) {
      output[i] = { ...current, x, y };
      changedIndices.push(i);
    }
  }
  return { path: output, changedIndices };
}
export function suggestedInterval(duration: number): number {
  if (duration <= 1.6) return 0.1;
  if (duration <= 5) return 0.2;
  if (duration <= 10) return 0.5;
  return 1;
}
interface SampleSlot { time: number; actualTime: number | null; point: PathPoint | null }
/** 목표 시각의 ±45% 구간 안에 실제로 관측된 가장 가까운 프레임만 선택.
 * 가까운 데이터가 없다면 공란으로 유지하고, 보간값을 실측값처럼 채우지 않습니다.
 */
export function sampleAtIntervals(path: PathPoint[], interval: number, maxRows = 26): SampleSlot[] {
  if (!path.length || !(interval > 0)) return [];
  const duration = Math.max(0, path[path.length - 1].time - path[0].time);
  const count = Math.min(maxRows, Math.floor((duration + interval * 1e-5) / interval) + 1);
  let nextIndex = 0;
  return Array.from({ length: count }, (_, i) => {
    const time = Number((i * interval).toFixed(6));
    const tolerance = Math.max(0.03, interval * 0.45);
    while (nextIndex + 1 < path.length && path[nextIndex + 1].time < time) nextIndex++;
    const candidates = [nextIndex, nextIndex + 1].filter(j => j < path.length);
    let closest = -1;
    let best = Number.POSITIVE_INFINITY;
    for (const j of candidates) {
      const diff = Math.abs(path[j].time - time);
      if (diff < best) { best = diff; closest = j; }
    }
    if (closest < 0 || best > tolerance) return { time, actualTime: null, point: null };
    return { time, actualTime: path[closest].time, point: path[closest] };
  });
}
/** 경사면의 시작점에서 끝점으로 향하는 방향을 단위벡터로 만들어요. */
export function axisFromPoints(start: MotionAxis, end: MotionAxis): MotionAxis | null {
  const dx = end.x - start.x, dy = end.y - start.y;
  const distance = Math.hypot(dx, dy);
  return distance >= 5 ? { x: dx / distance, y: dy / distance } : null;
}
export function projectAlongAxis(point: PathPoint, origin: PathPoint, axis: MotionAxis): number {
  return (point.x - origin.x) * axis.x + (point.y - origin.y) * axis.y;
}
/** 측정된 위치만 사용. 누락 표본에 속도/가속도를 채우지 않습니다. */
export function makeAnalysisRows(path: PathPoint[], interval: number, metersPerPixel: number | null, maxRows = 26, referenceOrigin?: PathPoint, axis?: MotionAxis | null): AnalysisRow[] {
  const slots = sampleAtIntervals(path, interval, maxRows);
  if (!slots.length) return [];
  const first = referenceOrigin ?? path[0];
  const scale = metersPerPixel ?? 1;
  const rows: AnalysisRow[] = slots.map((slot, i) => {
    const point = slot.point;
    const prev = i ? slots[i - 1] : null;
    const dt = point && prev?.point ? point.time - prev.point.time : 0;
    const s = point && axis ? projectAlongAxis(point, first, axis) * scale : null;
    const deltaS = point && prev?.point && axis ? projectAlongAxis(point, prev.point, axis) * scale : null;
    return {
      time: slot.time, actualTime: slot.actualTime,
      x: point ? (point.x - first.x) * scale : null,
      y: point ? (point.y - first.y) * scale : null,
      deltaX: point && prev?.point ? (point.x - prev.point.x) * scale : null,
      deltaY: point && prev?.point ? (point.y - prev.point.y) * scale : null,
      vx: point && prev?.point && dt > 1e-5 ? ((point.x - prev.point.x) * scale) / dt : null,
      vy: point && prev?.point && dt > 1e-5 ? ((point.y - prev.point.y) * scale) / dt : null,
      s, deltaS,
      vs: deltaS !== null && dt > 1e-5 ? deltaS / dt : null,
      a: null,
      status: point ? 'measured' : 'missing',
    };
  });
  for (let i = 2; i < rows.length; i++) {
    const now = rows[i], prev = rows[i - 1], before = rows[i - 2];
    if (now.vs === null || prev.vs === null || now.actualTime === null || prev.actualTime === null || before.actualTime === null) continue;
    const midpointDt = (now.actualTime - before.actualTime) / 2;
    if (midpointDt > 1e-5) now.a = (now.vs - prev.vs) / midpointDt;
  }
  return rows;
}
/** 최소제곱 직선 회귀 (분석 기록을 이론값으로 바꾸지 않습니다). */
function fitLinear(times: number[], values: number[]): number[] | null {
  const n = times.length;
  if (n < 2) return null;
  const sumT = times.reduce((s, x) => s + x, 0);
  const sumV = values.reduce((s, x) => s + x, 0);
  const sumTT = times.reduce((s, x) => s + x * x, 0);
  const sumTV = times.reduce((s, x, i) => s + x * values[i], 0);
  const den = n * sumTT - sumT * sumT;
  if (Math.abs(den) < 1e-10) return null;
  const b = (n * sumTV - sumT * sumV) / den;
  return [(sumV - b * sumT) / n, b];
}
/** 가우스 소거법: y(t)=a+b*t+c*t². */
function fitQuadratic(times: number[], values: number[]): number[] | null {
  if (times.length < 3) return null;
  const sums = [0, 0, 0, 0, 0];
  const weighted = [0, 0, 0];
  times.forEach((t, i) => {
    let power = 1;
    for (let j = 0; j <= 4; j++) { sums[j] += power; power *= t; }
    power = 1;
    for (let j = 0; j < 3; j++) { weighted[j] += values[i] * power; power *= t; }
  });
  const a = [
    [sums[0], sums[1], sums[2], weighted[0]],
    [sums[1], sums[2], sums[3], weighted[1]],
    [sums[2], sums[3], sums[4], weighted[2]],
  ];
  for (let k = 0; k < 3; k++) {
    let best = k;
    for (let r = k + 1; r < 3; r++) if (Math.abs(a[r][k]) > Math.abs(a[best][k])) best = r;
    if (Math.abs(a[best][k]) < 1e-10) return null;
    [a[k], a[best]] = [a[best], a[k]];
    const pivot = a[k][k];
    for (let col = k; col < 4; col++) a[k][col] /= pivot;
    for (let r = 0; r < 3; r++) {
      if (r === k) continue;
      const factor = a[r][k];
      for (let col = k; col < 4; col++) a[r][col] -= factor * a[k][col];
    }
  }
  return a.map(row => row[3]);
}
/** 교과서의 이상적인 수평 투사 운동(수평 일차, 연직 이차) 형태에 '측정값을 적합한' 참고 곡선.
 * 이론으로부터 독립적으로 예측한 물리적 정답이 아님을 UI에 명시합니다.
 */
export function fitMotionPath(path: PathPoint[], motion: MotionType = 'HORIZONTAL_PROJECTILE', axis?: MotionAxis | null): PathPoint[] {
  if (path.length < 3) return [];
  const ts = path.map(p => p.time);
  if (motion === 'INCLINED_PLANE') {
    if (!axis) return [];
    const origin = path[0];
    const distances = path.map(p => projectAlongAxis(p, origin, axis));
    const fit = fitQuadratic(ts, distances);
    if (!fit) return [];
    const perpendicularMean = path.reduce((sum, p) => sum + (-(p.x - origin.x) * axis.y + (p.y - origin.y) * axis.x), 0) / path.length;
    return path.map(p => {
      const s = fit[0] + fit[1] * p.time + fit[2] * p.time * p.time;
      return {time:p.time,x:origin.x+s*axis.x-perpendicularMean*axis.y,y:origin.y+s*axis.y+perpendicularMean*axis.x};
    });
  }
  const xFit = fitLinear(ts, path.map(p => p.x));
  const yFit = fitQuadratic(ts, path.map(p => p.y));
  if (!xFit || !yFit) return [];
  const meanX = path.reduce((sum, p) => sum + p.x, 0) / path.length;
  return path.map(p => ({ time: p.time, x: motion === 'FREE_FALL' ? meanX : xFit[0] + xFit[1] * p.time, y: yFit[0] + yFit[1] * p.time + yFit[2] * p.time * p.time }));
}
/** 영상 데이터에 2차식을 적합해 경사면 방향 가속도를 추정 (이론 가속도가 아님). */
export function estimateSlopeAcceleration(path: PathPoint[], axis: MotionAxis | null, metersPerPixel: number | null): number | null {
  if (!axis || path.length < 5) return null;
  const scale = metersPerPixel ?? 1;
  const origin = path[0];
  const fit = fitQuadratic(path.map(p => p.time), path.map(p => projectAlongAxis(p, origin, axis) * scale));
  return fit ? 2 * fit[2] : null;
}

export function formatNumber(value: number | null | undefined, digits = 2): string {
  return value == null || !Number.isFinite(value) ? '—' : value.toFixed(digits);
}
export function downloadCsv(filename: string, rows: Array<Array<string | number>>): void {
  const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
