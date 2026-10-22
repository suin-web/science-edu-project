'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, MouseEvent } from 'react';
import Script from 'next/script';
import type { CaptureResult, PathPoint } from './motionUtils';

// OpenCV.js CDN은 완전한 TS 타입 정의를 제공하지 않으므로 CV 호출에만 any를 사용합니다.
declare global {
  interface Window { cv: any }
}

interface VideoAnalyzerProps {
  currentStep: 'CAMERA_SETUP' | 'TRACKING';
  onTargetSelected: () => void;
  onTrackingComplete: (result: CaptureResult) => void;
  onTrackingError: () => void;
}

interface Target { x: number; y: number; h: number; s: number; v: number }
const MAX_WIDTH = 640; // 저사양 기기 부담을 줄이기 위한 최대 분석 가로 크기
const MAX_SECONDS = 15;
const TRACKING_LOST_SECONDS = 0.5; // 0.5초 이상 미검출 시 다른 물체 자동 재선택 금지

function rgbToHsv(red: number, green: number, blue: number) {
  const r = red / 255, g = green / 255, b = blue / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const diff = max - min;
  let h = 0;
  if (diff > 0) {
    if (max === r) h = ((g - b) / diff) % 6;
    else if (max === g) h = (b - r) / diff + 2;
    else h = (r - g) / diff + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h: Math.round(h / 2), s: Math.round(max ? (diff / max) * 255 : 0), v: Math.round(max * 255) };
}

export default function VideoAnalyzer({ currentStep, onTargetSelected, onTrackingComplete, onTrackingError }: VideoAnalyzerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const kindRef = useRef<'camera' | 'file'>('file');
  const targetRef = useRef<Target | null>(null);
  const pointsRef = useRef<PathPoint[]>([]);
  const finishRef = useRef<(reason?: CaptureResult['stopReason']) => void>(() => {});
  const callbacksRef = useRef({ onTrackingComplete, onTrackingError });

  const [cvScriptReady, setCvScriptReady] = useState(false);
  const [cvReady, setCvReady] = useState(false);
  const [sourceReady, setSourceReady] = useState(false);
  const [sourceKind, setSourceKind] = useState<'camera' | 'file' | null>(null);
  const [fileDuration, setFileDuration] = useState(0);
  const [clipStart, setClipStart] = useState(0);
  const [clipEnd, setClipEnd] = useState(MAX_SECONDS);
  const [seeking, setSeeking] = useState(false);
  const [target, setTarget] = useState<Target | null>(null);
  const [message, setMessage] = useState('');
  const [liveCount, setLiveCount] = useState(0);
  const [previewing, setPreviewing] = useState(false);
  const [previewBase, setPreviewBase] = useState(0);
  const [previewEnd, setPreviewEnd] = useState(0);
  const [previewPath, setPreviewPath] = useState<PathPoint[]>([]);
  const [previewReady, setPreviewReady] = useState(false);
  const [thumbnailFrames, setThumbnailFrames] = useState<{ time: number; image: string }[]>([]);
  const requestTokenRef = useRef(0);

  // 콜백 함수 변경만으로 영상 추적 루프가 재시작되는 것을 방지합니다.
  useEffect(() => { callbacksRef.current = { onTrackingComplete, onTrackingError }; }, [onTrackingComplete, onTrackingError]);

  useEffect(() => {
    if (!cvScriptReady) return;
    let cancelled = false;
    let attempts = 0;
    let timeoutId: ReturnType<typeof setTimeout>;
    // OpenCV.js 4.x CDN의 cv는 then()이 있어도 정식 Promise가 아닐 수 있습니다.
    // 따라서 cv.then(...).catch(...)를 연결하지 말고 실제 Mat 생성 가능 여부로 준비 상태를 검사합니다.
    const isUsable = (candidate: any): boolean => {
      if (!candidate || typeof candidate.Mat !== 'function' || typeof candidate.inRange !== 'function') return false;
      let probe: any;
      try {
        probe = new candidate.Mat(1, 1, candidate.CV_8UC1);
        return true;
      } catch {
        return false; // 스크립트는 로드되었지만 WASM 초기화가 끝나지 않았을 수 있음
      } finally {
        probe?.delete?.();
      }
    };
    const check = () => {
      if (cancelled) return;
      const cv = window.cv;
      if (isUsable(cv)) {
        setCvReady(true);
        return;
      }
      // 오직 진짜 Promise인 배포본만 Promise 방식으로 대기합니다.
      if (cv instanceof Promise) {
        cv.then(
          (runtime: any) => {
            if (cancelled) return;
            if (isUsable(runtime)) {
              window.cv = runtime;
              setCvReady(true);
            } else {
              timeoutId = setTimeout(check, 100);
            }
          },
          () => { if (!cancelled) setMessage('OpenCV 초기화에 실패했어요. 페이지를 새로고침해 주세요.'); }
        );
        return;
      }
      attempts++;
      if (attempts < 150) timeoutId = setTimeout(check, 100);
      else setMessage('OpenCV 초기화가 지연되고 있어요. 인터넷 연결 후 새로고침해 주세요.');
    };
    check();
    return () => { cancelled = true; clearTimeout(timeoutId); };
  }, [cvScriptReady]);

  const releaseSource = useCallback(() => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
      video.removeAttribute('src');
      video.load();
    }
  }, []);

  // 언마운트 시 (예: 분석 화면으로 이동) 카메라 및 파일 URL 해제
  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
  }, []);

  const resetSource = () => {
    requestTokenRef.current++; // 이전 카메라 권한 요청이 나중에 완료되어도 무시
    releaseSource();
    setSourceReady(false);
    setFileDuration(0);
    setClipStart(0);
    setClipEnd(MAX_SECONDS);
    setSeeking(false);
    setTarget(null);
    targetRef.current = null;
    pointsRef.current = [];
    setLiveCount(0);
    setPreviewing(false);
    setPreviewPath([]);
    setThumbnailFrames([]);
    setPreviewReady(false);
    setMessage('');
  };

  const startCamera = async () => {
    resetSource();
    const requestToken = requestTokenRef.current;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setMessage('이 주소에서는 카메라를 사용할 수 없어요. 같은 컴퓨터에서 http://localhost:3000으로 접속하거나 HTTPS 주소를 이용하세요. 동영상 업로드는 계속 사용할 수 있어요.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (requestToken !== requestTokenRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      streamRef.current = stream;
      kindRef.current = 'camera';
      setSourceKind('camera');
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
        if (video.videoWidth > 0) setSourceReady(true);
      }
    } catch (error) {
      if (requestToken !== requestTokenRef.current) return;
      const name = error instanceof DOMException ? error.name : '';
      if (name === 'NotAllowedError') setMessage('카메라 권한이 거부됐어요. 브라우저 주소창의 카메라 권한을 확인해 주세요.');
      else if (name === 'NotFoundError') setMessage('연결된 카메라를 찾을 수 없어요. 동영상을 업로드해 주세요.');
      else setMessage('카메라를 열 수 없어요. 다른 앱에서 사용 중인지 확인하거나 영상을 업로드해 주세요.');
      releaseSource();
    }
  };

  const handleUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // 같은 파일을 다시 선택할 수 있도록 초기화
    if (!file) return;
    resetSource();
    if (file.type && !file.type.startsWith('video/')) {
      setMessage('동영상 파일을 선택해 주세요.');
      return;
    }
    kindRef.current = 'file';
    setSourceKind('file');
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    const video = videoRef.current;
    if (video) { video.srcObject = null; video.src = url; video.load(); }
  };

  // 업로드 영상의 여러 시점을 작은 사진으로 보여 줍니다. 실험에 포함할 장면을 찾기 위한 기능입니다.
  useEffect(() => {
    if (sourceKind !== 'file' || !fileDuration || !sourceReady || !objectUrlRef.current) return;
    const url = objectUrlRef.current;
    let disposed = false;
    const probe = document.createElement('video');
    probe.muted = true; probe.preload = 'auto'; probe.playsInline = true;
    probe.src = url;
    const canvas = document.createElement('canvas');
    canvas.width = 132; canvas.height = 78;
    const ctx = canvas.getContext('2d');
    const waitFor = (name: string) => new Promise<void>((resolve, reject) => {
      const done = () => { cleanup(); resolve(); };
      const fail = () => { cleanup(); reject(new Error('preview failed')); };
      const cleanup = () => { probe.removeEventListener(name, done); probe.removeEventListener('error', fail); };
      probe.addEventListener(name, done, { once: true }); probe.addEventListener('error', fail, { once: true });
    });
    const run = async () => {
      try {
        if (probe.readyState < 1) await waitFor('loadedmetadata');
        if (probe.readyState < 2) await waitFor('loadeddata');
        const items: {time: number; image: string}[] = [];
        const n = 7;
        for (let i = 0; i < n && !disposed; i++) {
          const t = Math.max(0, Math.min(fileDuration - 0.05, (fileDuration - 0.05) * i / (n - 1)));
          if (Math.abs(probe.currentTime - t) > 0.04) {
            const pending = waitFor('seeked');
            probe.currentTime = t;
            await pending;
          }
          if (!ctx || !probe.videoWidth) continue;
          ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          const ratio = Math.min(canvas.width / probe.videoWidth, canvas.height / probe.videoHeight);
          const w = probe.videoWidth * ratio, h = probe.videoHeight * ratio;
          ctx.drawImage(probe, (canvas.width-w)/2, (canvas.height-h)/2, w, h);
          items.push({time:t, image:canvas.toDataURL('image/jpeg',0.65)});
        }
        if (!disposed) setThumbnailFrames(items);
      } catch { if (!disposed) setThumbnailFrames([]); }
    };
    void run();
    return () => { disposed = true; probe.pause(); probe.removeAttribute('src'); probe.load(); };
  }, [sourceKind, fileDuration, sourceReady]);

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video || kindRef.current !== 'file' || !Number.isFinite(video.duration)) return;
    const duration = Math.max(0, video.duration);
    setFileDuration(duration);
    setThumbnailFrames([]);
    setClipStart(0);
    setClipEnd(Math.min(duration, MAX_SECONDS));
  };

  const seekPreviewTo = (seconds: number) => {
    const video = videoRef.current;
    if (!video || kindRef.current !== 'file' || previewing) return;
    video.pause();
    targetRef.current = null;
    setTarget(null); // 다른 프레임에서는 색상 및 위치를 다시 선택해야 합니다.
    if (Math.abs(video.currentTime - seconds) > 0.005) {
      setSeeking(true);
      video.currentTime = seconds;
    } else setSeeking(false);
  };
  const changeClipStart = (value: number) => {
    const next = Math.min(Math.max(0, value), clipEnd - 0.2);
    setClipStart(next);
    seekPreviewTo(next);
  };
  const changeClipEnd = (value: number) => {
    setClipEnd(Math.max(clipStart + 0.2, Math.min(fileDuration, value)));
  };

  const handleLoadedData = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    if (kindRef.current === 'file' && currentStep === 'CAMERA_SETUP') video.pause();
    setSourceReady(true);
  };

  const handleSelectPoint = (event: MouseEvent<HTMLVideoElement>) => {
    if (currentStep !== 'CAMERA_SETUP' || previewing || seeking || !cvReady || !sourceReady || !frameRef.current || !videoRef.current) return;
    const video = videoRef.current;
    const canvas = frameRef.current;
    const width = Math.min(MAX_WIDTH, video.videoWidth);
    const height = Math.max(1, Math.round(width * video.videoHeight / video.videoWidth));
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    const rect = video.getBoundingClientRect();
    const x = Math.min(width - 1, Math.max(0, Math.floor((event.clientX - rect.left) / rect.width * width)));
    const y = Math.min(height - 1, Math.max(0, Math.floor((event.clientY - rect.top) / rect.height * height)));
    // 한 픽셀 노이즈를 줄이도록 클릭 주변 5×5 RGB를 평균 냅니다.
    const left = Math.max(0, x - 2), top = Math.max(0, y - 2);
    const image = ctx.getImageData(left, top, Math.min(5, width - left), Math.min(5, height - top));
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < image.data.length; i += 4) {
      r += image.data[i]; g += image.data[i + 1]; b += image.data[i + 2];
    }
    const pixels = image.data.length / 4;
    const hsv = rgbToHsv(r / pixels, g / pixels, b / pixels);
    if (hsv.s < 45 || hsv.v < 45) {
      setMessage('선택한 부분의 색상이 너무 흐리거나 어두워요. 밝고 선명한 색상의 물체 중심을 클릭해 주세요.');
      setTarget(null);
      return;
    }
    const nextTarget = { x, y, ...hsv };
    targetRef.current = nextTarget;
    setTarget(nextTarget);
    setMessage('물체를 선택했어요. 궤적을 미리 보거나 추적을 시작할 수 있어요.');
  };

  const startPreview = () => {
    const video = videoRef.current;
    if (!video || !target || !sourceReady || !cvReady || seeking || sourceKind !== 'file') return;
    const from = video.currentTime;
    if (from >= fileDuration - 0.05) { setMessage('영상의 앞부분으로 이동해 물체를 선택해 주세요.'); return; }
    setPreviewBase(from);
    setPreviewEnd(Math.min(fileDuration, from + MAX_SECONDS));
    setPreviewPath([]); setPreviewReady(false);
    setMessage('선택한 물체의 이동 경로를 미리 확인하고 있어요.');
    setPreviewing(true);
  };

  const startTracking = () => {
    if (!target || !sourceReady || !cvReady || seeking || previewing) return;
    const video = videoRef.current;
    // 영상이 선택한 시작 시점과 다른 장면에 있다면 해당 장면에서 물체를 다시 선택하도록 안내합니다.
    if (sourceKind === 'file' && video && Math.abs(video.currentTime - clipStart) > 0.12) {
      setMessage('선택한 분석 시작 시점으로 이동했어요. 그 장면에서 물체를 다시 클릭해 주세요.');
      seekPreviewTo(clipStart);
      return;
    }
    pointsRef.current = [];
    setLiveCount(0);
    setMessage('');
    onTargetSelected();
  };

  useEffect(() => {
    const isPreview = currentStep === 'CAMERA_SETUP' && previewing && kindRef.current === 'file';
    if (currentStep !== 'TRACKING' && !isPreview) return;
    if (!cvReady || !sourceReady || !target) return;
    const video = videoRef.current;
    const frameCanvas = frameRef.current;
    const overlay = overlayRef.current;
    if (!video || !frameCanvas || !overlay || !video.videoWidth) return;
    const frameCtx = frameCanvas.getContext('2d', { willReadFrequently: true });
    const overlayCtx = overlay.getContext('2d');
    if (!frameCtx || !overlayCtx) return;

    const width = Math.min(MAX_WIDTH, video.videoWidth);
    const height = Math.max(1, Math.round(width * video.videoHeight / video.videoWidth));
    frameCanvas.width = overlay.width = width;
    frameCanvas.height = overlay.height = height;
    const cv = window.cv;
    const hsvRange = target;
    // Hue가 0 또는 179에 가까운 빨간색인 경우 경계 양쪽을 모두 검색합니다.
    const hueLow = hsvRange.h - 12, hueHigh = hsvRange.h + 12;
    const satLow = Math.max(45, hsvRange.s - 85), satHigh = Math.min(255, hsvRange.s + 85);
    const valLow = Math.max(40, hsvRange.v - 100), valHigh = Math.min(255, hsvRange.v + 100);

    let src: any, rgb: any, hsv: any, mask: any, mask2: any, kernel: any;
    let low1: any, high1: any, low2: any, high2: any, hierarchy: any;
    let frameCallbackId: number | null = null;
    let rafId: number | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;
    let totalMs = 0, frames = 0, hits = 0, misses = 0;
    let startTime: number | null = null;
    let lastFallbackStamp = -1;
    let lastValid: PathPoint | null = null;

    const clearLoop = () => {
      stopped = true;
      if (frameCallbackId != null && 'cancelVideoFrameCallback' in video) video.cancelVideoFrameCallback(frameCallbackId);
      if (rafId != null) cancelAnimationFrame(rafId);
      if (timeoutId != null) clearTimeout(timeoutId);
    };

    const finish = (reason: CaptureResult['stopReason'] = 'manual') => {
      if (stopped) return;
      clearLoop();
      video.pause();
      const path = [...pointsRef.current];
      if (isPreview) {
        overlayCtx.clearRect(0, 0, width, height);
        setPreviewPath(path);
        setPreviewReady(true);
        setPreviewing(false);
        setTarget(null); targetRef.current = null;
        video.currentTime = clipStart;
        setMessage(path.length > 1 ? '빨간 선은 물체의 이동 경로예요. 분석 구간을 정한 뒤 시작 장면에서 물체를 다시 클릭하세요.' : '미리보기에서 물체를 거의 찾지 못했어요. 시작 장면이나 물체를 다시 선택해 주세요.');
        return;
      }
      if (path.length < 3 || path[path.length - 1].time - path[0].time < 0.05) {
        setMessage('유효한 위치 데이터가 부족해요. 물체를 다시 선택하고 더 오래 추적해 주세요.');
        setTarget(null); targetRef.current = null;
        callbacksRef.current.onTrackingError();
        if (kindRef.current === 'file') { video.currentTime = clipStart; }
        return;
      }
      const image = document.createElement('canvas');
      image.width = width; image.height = height;
      const ctx = image.getContext('2d');
      if (ctx) ctx.drawImage(frameCanvas, 0, 0, width, height);
      callbacksRef.current.onTrackingComplete({
        path, width, height,
        snapshot: image.toDataURL('image/jpeg', 0.82),
        inputType: kindRef.current,
        processedFrames: frames,
        detectedFrames: hits,
        averageProcessingMs: frames ? totalMs / frames : 0,
        durationSeconds: path[path.length - 1].time,
        selectedStartSeconds: kindRef.current === 'file' ? clipStart : 0,
        selectedEndSeconds: kindRef.current === 'file' ? clipEnd : null,
        stopReason: reason,
        missedFrames: misses,
      });
    };
    finishRef.current = finish;

    try {
      src = new cv.Mat(height, width, cv.CV_8UC4);
      rgb = new cv.Mat(); hsv = new cv.Mat(); mask = new cv.Mat(); mask2 = new cv.Mat();
      hierarchy = new cv.Mat();
      kernel = cv.Mat.ones(3, 3, cv.CV_8U);
      // cv.inRange의 하한/상한을 Mat으로 전달 (OpenCV.js 4.x API).
      const makeBound = (h: number, s: number, v: number) => new cv.Mat(height, width, cv.CV_8UC3, new cv.Scalar(h, s, v));
      low1 = makeBound(Math.max(0, hueLow), satLow, valLow);
      high1 = makeBound(Math.min(179, hueHigh), satHigh, valHigh);
      if (hueLow < 0 || hueHigh > 179) {
        low2 = makeBound(hueLow < 0 ? 180 + hueLow : 0, satLow, valLow);
        high2 = makeBound(hueLow < 0 ? 179 : hueHigh - 180, satHigh, valHigh);
      }
    } catch (error) {
      console.error('OpenCV 초기화 오류', error);
      setMessage('영상처리 초기화에 실패했어요. 새로고침 후 다시 시도해 주세요.');
      if (isPreview) setPreviewing(false);
      else callbacksRef.current.onTrackingError();
      for (const mat of [src, rgb, hsv, mask, mask2, kernel, low1, high1, low2, high2, hierarchy]) mat?.delete?.();
      return;
    }

    const process = (clockMs: number, mediaTime: number | null) => {
      if (stopped || video.paused || video.ended || video.readyState < 2) return;
      const absoluteSeconds = kindRef.current === 'file'
        ? (mediaTime ?? video.currentTime)
        : clockMs / 1000;
      if (startTime === null) startTime = absoluteSeconds;
      const time = Math.max(0, absoluteSeconds - (kindRef.current === 'file' ? (isPreview ? previewBase : clipStart) : startTime));
      if (kindRef.current === 'file' && absoluteSeconds >= (isPreview ? previewEnd : clipEnd) - 0.0001) { finish('segment_end'); return; }
      if (time >= MAX_SECONDS) { finish('limit'); return; }
      const started = performance.now();
      let contours: any = null;
      try {
        frameCtx.drawImage(video, 0, 0, width, height);
        src.data.set(frameCtx.getImageData(0, 0, width, height).data);
        cv.cvtColor(src, rgb, cv.COLOR_RGBA2RGB);
        cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
        cv.inRange(hsv, low1, high1, mask);
        if (low2 && high2) {
          cv.inRange(hsv, low2, high2, mask2);
          cv.bitwise_or(mask, mask2, mask);
        }
        cv.morphologyEx(mask, mask, cv.MORPH_OPEN, kernel);
        cv.morphologyEx(mask, mask, cv.MORPH_CLOSE, kernel);
        contours = new cv.MatVector();
        cv.findContours(mask, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
        const previous = lastValid ?? targetRef.current;
        const elapsedSinceHit = lastValid ? Math.max(0, time - lastValid.time) : 0;
        // 오래 놓친 뒤 탐색 범위를 계속 키우면 배경의 같은 색 물체를 잘못 잡습니다.
        if (lastValid && elapsedSinceHit >= TRACKING_LOST_SECONDS) { finish('tracking_lost'); return; }
        const maxJump = lastValid ? Math.max(22, width * 0.1 + elapsedSinceHit * width * 0.35) : width * 0.22;
        const minArea = Math.max(12, width * height * 0.00005);
        let best: { x: number; y: number; dist: number } | null = null;
        for (let i = 0; i < contours.size(); i++) {
          const contour = contours.get(i);
          try {
            const area = cv.contourArea(contour);
            if (area < minArea || area > width * height * 0.35) continue;
            const moments = cv.moments(contour);
            if (!moments.m00) continue;
            const x = moments.m10 / moments.m00, y = moments.m01 / moments.m00;
            const dist = Math.hypot(x - previous!.x, y - previous!.y);
            if (dist <= maxJump && (!best || dist < best.dist)) best = { x, y, dist };
          } finally { contour.delete(); }
        }
        frames++;
        if (!best) misses++;
        if (best) {
          const prior = pointsRef.current[pointsRef.current.length - 1];
          if (!prior || time > prior.time + 0.0001) {
            const point: PathPoint = { x: best.x, y: best.y, time };
            pointsRef.current.push(point);
            lastValid = point;
            hits++;
          }
        }
        overlayCtx.clearRect(0, 0, width, height);
        const points = pointsRef.current;
        if (points.length > 0) {
          overlayCtx.strokeStyle = '#ef4444'; overlayCtx.lineWidth = 2;
          overlayCtx.beginPath();
          points.forEach((p, i) => { if (i === 0 || p.time - points[i - 1].time > 0.18) overlayCtx.moveTo(p.x, p.y); else overlayCtx.lineTo(p.x, p.y); });
          overlayCtx.stroke();
          const latest = points[points.length - 1];
          overlayCtx.fillStyle = '#facc15';
          overlayCtx.beginPath(); overlayCtx.arc(latest.x, latest.y, 5, 0, Math.PI * 2); overlayCtx.fill();
        }
        if (frames % 8 === 0 && !isPreview) setLiveCount(points.length); // 매 프레임 React 상태 변경 금지
      } catch (error) {
        console.error('프레임 분석 실패', error);
        clearLoop();
        setMessage('영상 분석 중 문제가 발생했어요. 다른 영상으로 다시 시도하거나 새로고침해 주세요.');
        setTarget(null); targetRef.current = null;
        if (isPreview) setPreviewing(false);
        else callbacksRef.current.onTrackingError();
      } finally {
        contours?.delete?.();
        totalMs += performance.now() - started;
      }
    };

    const frameCallback = (now: number, metadata: VideoFrameCallbackMetadata) => {
      frameCallbackId = null;
      process(kindRef.current === 'file' ? now : (metadata.captureTime ?? now), kindRef.current === 'file' ? metadata.mediaTime : null);
      if (!stopped) frameCallbackId = video.requestVideoFrameCallback(frameCallback);
    };
    const fallbackLoop = (now: number) => {
      rafId = null;
      const timestamp = kindRef.current === 'file' ? video.currentTime : now / 1000;
      // 지원하지 않는 브라우저의 대체 경로: 30fps 상한 및 중복 시간 배제
      if (timestamp > lastFallbackStamp + (kindRef.current === 'file' ? 0.001 : 1 / 30)) {
        lastFallbackStamp = timestamp;
        process(kindRef.current === 'file' ? now : now, kindRef.current === 'file' ? video.currentTime : null);
      }
      if (!stopped) rafId = requestAnimationFrame(fallbackLoop);
    };

    const begin = async () => {
      try {
        await video.play();
        if (stopped) return;
        if ('requestVideoFrameCallback' in video) frameCallbackId = video.requestVideoFrameCallback(frameCallback);
        else rafId = requestAnimationFrame(fallbackLoop);
        timeoutId = setTimeout(() => finish('limit'), (MAX_SECONDS + 3) * 1000);
      } catch (error) {
        if (!stopped) {
          console.error('영상 재생 실패', error);
          setMessage('동영상을 재생할 수 없어요. 재생 가능한 MP4/WebM 파일을 이용해 주세요.');
          setTarget(null); targetRef.current = null;
          if (isPreview) setPreviewing(false);
          else callbacksRef.current.onTrackingError();
        }
      }
    };
    void begin();
    return () => {
      clearLoop();
      video.pause();
      for (const mat of [src, rgb, hsv, mask, mask2, kernel, low1, high1, low2, high2, hierarchy]) mat?.delete?.();
    };
  }, [currentStep, previewing, previewBase, previewEnd, cvReady, sourceReady, target, clipStart, clipEnd]);

  const canSelect = sourceReady && cvReady && !seeking;
  const displayMarker = target && videoRef.current?.videoWidth;
  const markerX = displayMarker ? (target!.x / Math.min(MAX_WIDTH, videoRef.current!.videoWidth)) * 100 : 0;
  const markerY = displayMarker ? (target!.y / Math.max(1, Math.round(Math.min(MAX_WIDTH, videoRef.current!.videoWidth) * videoRef.current!.videoHeight / videoRef.current!.videoWidth))) * 100 : 0;

  return (
    <div className="w-full max-w-3xl mx-auto space-y-4">
      <Script src="https://docs.opencv.org/4.7.0/opencv.js" strategy="afterInteractive"
        onReady={() => setCvScriptReady(true)}
        onError={() => setMessage('OpenCV.js를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.')} />
      <h2 className="text-xl font-bold text-center">1. 실험 영상 준비 및 추적</h2>
      {currentStep === 'CAMERA_SETUP' && (
        <div className="flex flex-col sm:flex-row gap-3 bg-white rounded-xl p-4">
          <button type="button" onClick={startCamera} disabled={!cvReady} className="flex-1 rounded-xl bg-gray-900 disabled:opacity-50 text-white py-3 font-semibold">
            {cvReady ? '카메라 켜기' : 'OpenCV 불러오는 중...'}
          </button>
          <label className="flex-1 rounded-xl bg-blue-100 text-blue-900 py-3 text-center font-semibold cursor-pointer">
            동영상 업로드
            <input className="hidden" type="file" accept="video/*" onChange={handleUpload} />
          </label>
        </div>
      )}
      {message && <p role="alert" className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 text-sm">{message}</p>}
      <div className={`relative bg-black rounded-xl overflow-hidden ${sourceReady ? '' : 'min-h-[240px]'}`}>
        <video ref={videoRef} className={`block w-full h-auto ${currentStep === 'CAMERA_SETUP' && canSelect && !previewing ? 'cursor-crosshair' : ''}`}
          playsInline muted autoPlay={false} onClick={handleSelectPoint}
          onLoadedMetadata={handleLoadedMetadata}
          onLoadedData={handleLoadedData}
          onSeeked={() => setSeeking(false)}
          onEnded={() => { if (currentStep === 'TRACKING' || previewing) finishRef.current('video_end'); }}
          onError={() => { if (sourceKind === 'file') setMessage('이 동영상은 브라우저에서 재생하지 못해요. MP4(H.264) 또는 WebM을 시도해 주세요.'); }}
        />
        <canvas ref={frameRef} className="hidden" />
        <canvas ref={overlayRef} className="absolute inset-0 w-full h-full pointer-events-none" />
        {currentStep === 'CAMERA_SETUP' && previewReady && previewPath.length > 1 && videoRef.current?.videoWidth ? (
          <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox={`0 0 ${Math.min(MAX_WIDTH, videoRef.current.videoWidth)} ${Math.max(1,Math.round(Math.min(MAX_WIDTH,videoRef.current.videoWidth)*videoRef.current.videoHeight/videoRef.current.videoWidth))}`} preserveAspectRatio="none">
            <polyline points={previewPath.map(p=>`${p.x},${p.y}`).join(' ')} fill="none" stroke="#ef4444" strokeWidth="2.5" opacity="0.75" />
            <polyline points={previewPath.filter(p=>p.time+previewBase>=clipStart && p.time+previewBase<=clipEnd).map(p=>`${p.x},${p.y}`).join(' ')} fill="none" stroke="#22c55e" strokeWidth="3.5" />
          </svg>
        ) : null}
        {currentStep === 'CAMERA_SETUP' && displayMarker && (
          <div className="absolute border-4 border-yellow-400 rounded-full w-5 h-5 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{ left: `${markerX}%`, top: `${markerY}%` }} />
        )}
        {!sourceReady && <div className="absolute inset-0 flex items-center justify-center text-white text-sm pointer-events-none">카메라를 켜거나 동영상을 올려 주세요.</div>}
      </div>
      {currentStep === 'CAMERA_SETUP' && sourceKind === 'file' && fileDuration >= 0.25 && (
        <section className="bg-white rounded-xl p-4 space-y-4">
          <h3 className="font-semibold">분석할 장면 선택</h3>
          <p className="text-sm text-gray-600">아래 사진을 눌러 장면을 확인하세요. 물체를 클릭하고 <strong>궤적 미리보기</strong>를 누르면 움직인 경로가 표시돼요.</p>
          {thumbnailFrames.length > 0 && <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
            {thumbnailFrames.map((frame,i) => <button key={i} type="button" disabled={previewing} onClick={() => seekPreviewTo(frame.time)} className="rounded-md border overflow-hidden text-center disabled:opacity-50 hover:border-blue-500" title={`${frame.time.toFixed(1)}초 장면으로 이동`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={frame.image} alt={`${frame.time.toFixed(1)}초 장면`} className="w-full aspect-video object-contain bg-gray-900" />
              <span className="block text-xs py-1">{frame.time.toFixed(1)}초</span>
            </button>)}
          </div>}
          <div className="flex flex-wrap gap-2 items-center">
            <button type="button" disabled={!canSelect || !target || previewing} onClick={startPreview} className="bg-gray-900 text-white rounded-lg px-4 py-2 text-sm disabled:opacity-40">{previewing ? '궤적 확인 중...' : '선택한 물체 궤적 미리보기'}</button>
            {previewPath.length > 1 && <span className="text-xs text-gray-600">빨강: 미리 추적한 경로 · 초록: 선택 구간의 경로</span>}
          </div>
          <p className="text-xs text-gray-500">미리보기는 최대 15초를 재생하며 실제 추적과 같은 색상 검출 방법을 이용해요. 구간과 물체를 확정한 뒤 추적을 다시 실행합니다.</p>
          <label className="block text-sm">시작: {clipStart.toFixed(2)}초
            <input type="range" disabled={previewing} min={0} max={Math.max(0, clipEnd - 0.2)} step="0.05" value={clipStart}
              onChange={(e: ChangeEvent<HTMLInputElement>) => changeClipStart(Number(e.target.value))} className="block w-full" />
          </label>
          <label className="block text-sm">종료: {clipEnd.toFixed(2)}초
            <input type="range" disabled={previewing} min={Math.min(fileDuration, clipStart + 0.2)} max={Math.min(fileDuration, clipStart + MAX_SECONDS)} step="0.05" value={clipEnd}
              onChange={(e: ChangeEvent<HTMLInputElement>) => changeClipEnd(Number(e.target.value))} className="block w-full" />
          </label>
          <p className="text-xs text-gray-600">선택한 구간: {(clipEnd-clipStart).toFixed(2)}초 / 전체 영상 {fileDuration.toFixed(2)}초. 선택이 끝나면 시작 장면의 물체를 클릭하세요.</p>
        </section>
      )}
      {currentStep === 'CAMERA_SETUP' ? (
        <div className="text-center space-y-3">
          <p className="text-gray-700 text-sm">{!sourceReady ? '영상을 준비해 주세요.' : '선택한 분석 시작 장면에서 추적할 물체의 중심을 클릭해 주세요.'}</p>
          <button type="button" onClick={startTracking} disabled={!canSelect || !target || previewing}
            className="px-8 py-3 bg-green-600 disabled:bg-gray-300 text-white font-bold rounded-xl">물체 인식 및 추적 시작</button>
        </div>
      ) : (
        <div className="text-center space-y-3">
          <p className="font-bold text-red-600">추적 중 (최대 {MAX_SECONDS}초) · 위치 기록 {liveCount}개</p>
          <button type="button" onClick={() => finishRef.current('manual')} className="px-8 py-3 bg-purple-600 text-white font-bold rounded-xl">추적 종료 및 분석하기</button>
        </div>
      )}
      <p className="text-xs text-gray-500">물체를 0.5초 이상 놓치면 잘못된 재인식을 방지하기 위해 추적을 중단합니다. 색상 기반 추적은 비슷한 색상의 물체, 가림, 조명 변화에 취약해요. 카메라를 고정하고 물체가 화면에 충분히 크게 보이도록 촬영해 주세요.</p>
    </div>
  );
}
