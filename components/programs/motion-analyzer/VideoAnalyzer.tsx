'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import Script from 'next/script';

interface VideoAnalyzerProps {
  currentStep: 'CAMERA_SETUP' | 'TRACKING';
  onTargetSelected: (x: number, y: number) => void;
  // 전체 궤적 배열을 전달하도록 Props 타입 변경 ✨
  onTrackingComplete: (path: PathPoint[]) => void; 
  onTrackingError: () => void;
}

// 물체 좌표와 시간을 담을 타입 (Main 파일과 동일)
interface PathPoint {
  x: number;
  y: number;
  time: number;
}

declare global {
  interface Window {
    cv: any;
  }
}

export default function VideoAnalyzer({ 
  currentStep, 
  onTargetSelected, 
  onTrackingComplete,
  onTrackingError 
}: VideoAnalyzerProps) {
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null); // 실시간 궤적 그리기
  const recCanvasRef = useRef<HTMLCanvasElement>(null); // 비디오 프레임 따내기

  const [videoSource, setVideoSource] = useState<string | MediaStream | null>(null);
  const [targetCoords, setTargetCoords] = useState<{ x: number; y: number } | null>(null);
  const [targetColorHSV, setTargetColorHSV] = useState<number[] | null>(null);
  
  // 변경: 부모에게 전달하기 위해 궤적 데이터를 상태로 관리 ✨
  const [trajectoryPath, setTrajectoryPath] = useState<PathPoint[]>([]); 
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isCVLoaded, setIsCVLoaded] = useState(false);

  const [trackingStartTime, setTrackingStartTime] = useState<number | null>(null);
  const [prevPoint, setPrevPoint] = useState<PathPoint | null>(null);

  const onCvLoaded = () => {
    console.log('OpenCV.js 로딩 완료! 🚀');
    setIsCVLoaded(true);
  };

  const startCamera = async () => {
    try {
      setErrorMsg('');
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setVideoSource(stream);
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      console.error("카메라 접근 에러:", err);
      setErrorMsg('카메라를 찾을 수 없거나 권한이 거부되었습니다.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setErrorMsg('');
      const fileUrl = URL.createObjectURL(file);
      setVideoSource(fileUrl);
      if (videoRef.current) {
        videoRef.current.srcObject = null; 
        videoRef.current.src = fileUrl;
      }
    }
  };

  const handleVideoClick = (e: React.MouseEvent<HTMLVideoElement>) => {
    if (!videoSource || currentStep === 'TRACKING' || !isCVLoaded) return; 

    if (!videoRef.current || !recCanvasRef.current) return;
    const video = videoRef.current;
    const canvas = recCanvasRef.current;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    const rect = video.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const realX = Math.round((e.clientX - rect.left) * scaleX);
    const realY = Math.round((e.clientY - rect.top) * scaleY);

    setTargetCoords({ x: e.clientX - rect.left, y: e.clientY - rect.top }); // UI 표시용

    const pixel = context.getImageData(realX, realY, 1, 1).data;
    const rgb = [pixel[0], pixel[1], pixel[2]];

    const cv = window.cv;
    const srcRGB = new cv.Mat(1, 1, cv.CV_8UC3, new cv.Scalar(rgb[0], rgb[1], rgb[2]));
    const destHSV = new cv.Mat();
    cv.cvtColor(srcRGB, destHSV, cv.COLOR_RGB2HSV);
    
    const hsv = destHSV.data;
    setTargetColorHSV([
      Math.max(0, hsv[0] - 10), Math.min(180, hsv[0] + 10), // H 범위
      50, 255, 50, 255, // S, V 범위 (너무 어두운 채도/명도는 제외) ✨
    ]);

    srcRGB.delete(); destHSV.delete();
  };

  const checkValidMotion = useCallback((newPoint: PathPoint) => {
    if (!prevPoint) return true;
    const dx = newPoint.x - prevPoint.x;
    const dy = newPoint.y - prevPoint.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    // 한 프레임당 허용 오차 거리 (100px)
    const MAX_ALLOWED_DISTANCE = 100; 
    if (distance > MAX_ALLOWED_DISTANCE) {
      alert("⚠️ 비정상적인 움직임이 감지되었습니다. 물체를 천천히 던지거나 실험 환경을 확인하고 다시 지정해 주세요.");
      setTargetCoords(null); setTargetColorHSV(null); setPrevPoint(null); setTrajectoryPath([]);
      onTrackingError();
      return false;
    }
    return true;
  }, [prevPoint, onTrackingError]);


  // --- [5. [최종 보스] 매 프레임 CV 추적 및 실시간 캔버스 그리기 (useEffect)] ---
  useEffect(() => {
    if (currentStep !== 'TRACKING' || !videoSource || !targetColorHSV || !isCVLoaded) return;
    if (!videoRef.current || !canvasRef.current || !recCanvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current; // 투명 도화지
    const recCanvas = recCanvasRef.current; // 보이지 않는 도화지
    const context = canvas.getContext('2d');
    const recContext = recCanvas.getContext('2d', { willReadFrequently: true });
    
    if (!context || !recContext) return;
    const cv = window.cv;

    recCanvas.width = video.videoWidth;
    recCanvas.height = video.videoHeight;
    canvas.width = video.getBoundingClientRect().width; 
    canvas.height = video.getBoundingClientRect().height;

    // 실험 시작 시점 기록
    if (trackingStartTime === null) {
      setTrackingStartTime(Date.now());
      setTrajectoryPath([]); // 궤적 초기화 ✨
      setPrevPoint(null); 
    }

    // OpenCV 임시 객체들 선언
    let src = new cv.Mat(recCanvas.height, recCanvas.width, cv.CV_8UC4);
    let destHSV = new cv.Mat();
    let mask = new cv.Mat();
    let lowHSV = new cv.Scalar(targetColorHSV[0], targetColorHSV[2], targetColorHSV[4]);
    let highHSV = new cv.Scalar(targetColorHSV[1], targetColorHSV[3], targetColorHSV[5]);
    let M_morph = cv.Mat.ones(5, 5, cv.CV_8U);

    let loopInterval: NodeJS.Timeout;

    // --- [핵심] 프레임 처리 루프 함수 ---
    const processFrame = () => {
      if (video.paused || video.ended) {
        if (loopInterval) clearInterval(loopInterval);
        return;
      }

      recContext.drawImage(video, 0, 0, recCanvas.width, recCanvas.height);
      src.data.set(recContext.getImageData(0, 0, recCanvas.width, recCanvas.height).data);
      cv.cvtColor(src, destHSV, cv.COLOR_RGBA2RGB); 
      cv.cvtColor(destHSV, destHSV, cv.COLOR_RGB2HSV);
      cv.inRange(destHSV, lowHSV, highHSV, mask);

      // 노이즈 제거 ✨
      cv.morphologyEx(mask, mask, cv.MORPH_CLOSE, M_morph); 
      cv.morphologyEx(mask, mask, cv.MORPH_OPEN, M_morph); 

      const M_moments = cv.moments(mask, true);
      if (M_moments.m00 > 0) { 
        const x = Math.round(M_moments.m10 / M_moments.m00);
        const y = Math.round(M_moments.m01 / M_moments.m00);

        const rect = video.getBoundingClientRect();
        const scaleX = rect.width / recCanvas.width;
        const scaleY = rect.height / recCanvas.height;
        const screenX = x * scaleX;
        const screenY = y * scaleY;

        const time = (Date.now() - (trackingStartTime ?? Date.now())) / 1000;
        const newPoint: PathPoint = { x: screenX, y: screenY, time };

        if (checkValidMotion(newPoint)) {
          // 상태 업데이트 ✨
          setTrajectoryPath(prev => [...prev, newPoint]); 
          setPrevPoint(newPoint);
        } else {
          if (loopInterval) clearInterval(loopInterval);
          return;
        }
      }
    };

    // 1초에 30번 프레임 처리 (30 FPS)
    loopInterval = setInterval(processFrame, 1000 / 30); 

    // 컴포넌트 꺼지거나 단계 바뀔 때 cleanup 함수
    return () => {
      if (loopInterval) clearInterval(loopInterval);
      src.delete(); destHSV.delete(); mask.delete(); M_morph.delete();
    };

  }, [currentStep, videoSource, targetColorHSV, isCVLoaded, trackingStartTime, checkValidMotion]);


  // --- [6. 실시간 궤적(점)을 캔버스에 그리는 useEffect 추가] ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.width || !canvas.height) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    // 1. 투명 캔버스를 싹 지웁니다. ✨
    context.clearRect(0, 0, canvas.width, canvas.height);

    // 2. 누적된 좌표 배열(trajectoryPath) 전체를 매 프레임 다시 그립니다. ✨
    if (trajectoryPath.length > 0) {
      context.fillStyle = '#ef4444'; // 빨간색 점 ✨
      trajectoryPath.forEach(p => {
        context.beginPath();
        context.arc(p.x, p.y, 4, 0, 2 * Math.PI); // 반지름 4px짜리 원
        context.fill();
      });
    }

  }, [trajectoryPath]); // trajectoryPath 상태가 바뀔 때마다 실행 ✨


  // --- [7. 시간 초과 및 카메라 정지 로직] (기존 유지) ---
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (currentStep === 'TRACKING') {
      timer = setTimeout(() => {
        alert("⚠️ 측정 시간이 너무 깁니다. 올바른 물리 실험인지 확인하고 다시 지정해 주세요.");
        setTargetCoords(null); setTargetColorHSV(null); setPrevPoint(null); setTrajectoryPath([]);
        onTrackingError();
      }, 10000); // 10초
    }
    return () => clearTimeout(timer);
  }, [currentStep, onTrackingError]);

  useEffect(() => {
    return () => {
      if (videoSource && typeof videoSource === 'object' && videoSource instanceof MediaStream) {
        console.log("실험이 끝나 카메라 연결을 끊습니다.");
        videoSource.getTracks().forEach(track => track.stop());
        setVideoSource(null);
      }
    };
  }, [videoSource]);

  return (
    <>
      <Script 
        src="https://docs.opencv.org/4.7.0/opencv.js" 
        strategy="lazyOnload"
        onLoad={onCvLoaded}
        onError={() => setErrorMsg('OpenCV.js 라이브러리 로딩에 실패했습니다.')}
      />

      <div className="w-full flex flex-col items-center gap-8 animate-fade-in-up">
        
        {/* 컨트롤 패널 */}
        {currentStep === 'CAMERA_SETUP' && (
          <div className="w-full max-w-2xl bg-white p-6 rounded-2xl shadow-lg border border-gray-100 flex flex-col gap-6">
            <div className="flex flex-col md:flex-row gap-4">
              <button onClick={startCamera} disabled={!isCVLoaded} className={`flex-1 flex items-center justify-center gap-2.5 px-6 py-3.5 bg-gray-900 text-white rounded-xl font-semibold hover:bg-gray-800 transition shadow-lg shadow-gray-900/30 ${!isCVLoaded ? 'opacity-50 cursor-not-allowed' : ''}`}>
                {isCVLoaded ? '📷 카메라 켜기' : '🎥 OpenCV 로딩 중...'}
              </button>
              <label className="flex-1 flex items-center justify-center gap-2.5 px-6 py-3.5 bg-gray-100 text-gray-800 rounded-xl font-semibold hover:bg-gray-200 transition cursor-pointer">
                📁 동영상 업로드
                <input type="file" accept="video/*" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="w-full max-w-2xl bg-red-50 p-4 rounded-xl border border-red-100 animate-fade-in">
            <p className="text-sm text-red-900 font-bold">{errorMsg}</p>
          </div>
        )}

        {/* 비디오 화면 */}
        <div className={`relative w-full max-w-2xl bg-black rounded-3xl overflow-hidden border-4 transition-all duration-300 ${currentStep === 'TRACKING' ? 'border-red-500 shadow-xl shadow-red-500/30' : 'border-gray-100 shadow-inner'}`}>
          <video ref={videoRef} autoPlay playsInline muted onClick={handleVideoClick} className={`w-full h-auto ${currentStep === 'CAMERA_SETUP' ? 'cursor-crosshair' : 'cursor-default'} ${videoSource ? 'opacity-100' : 'opacity-0'}`} />
          <canvas ref={recCanvasRef} className="hidden" />
          {/* 실시간 궤적(점)을 그리는 투명 캔버스 (z-index 10) ✨ */}
          <canvas ref={canvasRef} className="absolute top-0 left-0 w-full h-full pointer-events-none z-10" />
          {/* 타겟 마커 (z-index 20) ✨ */}
          {targetCoords && currentStep === 'CAMERA_SETUP' && (
            <div className="absolute w-6 h-6 border-4 border-red-500 rounded-full pointer-events-none transform -translate-x-1/2 -translate-y-1/2 animate-fade-in z-20" style={{ left: targetCoords.x, top: targetCoords.y }}>
              <div className="w-1.5 h-1.5 bg-red-500 rounded-full"></div>
            </div>
          )}
        </div>

        {/* 하단 버튼 및 안내 문구 */}
        <div className="w-full text-center space-y-5">
          {currentStep === 'CAMERA_SETUP' ? (
            <>
              <p className="text-lg text-gray-700 font-semibold">
                {targetCoords ? "타겟이 선택되었습니다!" : "영상에서 추적할 물체의 중심을 마우스로 정확하게 클릭해 주세요."}
              </p>
              <button 
                onClick={() => targetCoords && onTargetSelected(targetCoords.x, targetCoords.y)}
                disabled={!targetCoords || !targetColorHSV}
                className={`px-10 py-4 rounded-xl font-bold transition-all text-lg ${targetCoords && targetColorHSV ? 'bg-green-500 text-white hover:bg-green-600' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
              >
                물체 인식 및 추적 시작
              </button>
            </>
          ) : (
            <>
              <p className="text-lg text-red-600 font-extrabold animate-pulse">
                물체의 궤적을 추적하고 있습니다... (10초 초과 시 자동 취소)
              </p>
              <button 
                // 최종 수정: 궤적 데이터 배열(trajectoryPath)을 부모 컴포넌트에 전달 ✨
                onClick={() => onTrackingComplete(trajectoryPath)} 
                className="px-10 py-4 bg-purple-600 text-white rounded-xl font-bold text-lg hover:bg-purple-700 transition-colors"
              >
                추적 종료 및 분석하기
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}