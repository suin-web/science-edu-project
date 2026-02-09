"use client";

import React, { useRef, useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { FilesetResolver, ObjectDetector } from '@mediapipe/tasks-vision';

const MotionMain = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [trackingData, setTrackingData] = useState<{ t: number; y: number; v: number }[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [detector, setDetector] = useState<ObjectDetector | null>(null);

  // 1. AI 모델 초기화
  useEffect(() => {
    const initAI = async () => {
      const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm");
      const objectDetector = await ObjectDetector.createFromOptions(vision, {
        baseOptions: { modelAssetPath: `https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite` },
        scoreThreshold: 0.5,
        runningMode: "VIDEO"
      });
      setDetector(objectDetector);
    };
    initAI();
  }, []);

  // 2. 카메라 켜기
const startCamera = async () => {
  try {
    // 1. 기존에 켜져 있을지 모르는 카메라 끄기
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }

    // 2. 카메라 요청
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { 
        width: { ideal: 640 }, 
        height: { ideal: 480 },
        facingMode: "user" 
      }
    });

    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      console.log("카메라 연결 성공!");
    }
  } catch (err: any) { // 여기에 : any를 붙여주면 빨간 줄이 사라집니다!
    // err.name을 안전하게 확인
    if (err.name === 'NotReadableError' || err.message?.includes('source')) {
      alert("카메라가 다른 프로그램(Zoom, Meet 등)에서 사용 중입니다. 다른 앱을 끈 뒤 새로고침(F5) 해주세요.");
    } else {
      console.error("카메라 상세 에러:", err);
      alert(`카메라 연결 실패: ${err.name}`);
    }
  }
};

  // 3. 추적 로직 (단순화된 예시)
  const handleCanvasClick = (e: React.MouseEvent) => {
    if (!isRecording) {
      alert("인식 시작 버튼을 먼저 눌러주세요!");
      return;
    }
    // 클릭한 지점의 좌표를 기반으로 추적 대상 설정 로직이 들어갑니다.
    console.log("물체 지정 완료:", e.clientX, e.clientY);
  };

  return (
    <div className="flex flex-col items-center p-6 gap-4 bg-slate-50">
      <h2 className="text-xl font-bold text-blue-600">중력장 내 운동 분석 시스템</h2>
      
      {!showAnalysis ? (
        <div className="relative border-4 border-slate-300 rounded-xl overflow-hidden shadow-2xl">
          <video ref={videoRef} autoPlay playsInline className="w-[640px] h-[480px] bg-black" />
          <canvas 
            ref={canvasRef} 
            onClick={handleCanvasClick}
            className="absolute top-0 left-0 w-full h-full cursor-crosshair" 
          />
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
            <button onClick={startCamera} className="bg-blue-500 text-white px-4 py-2 rounded-full hover:bg-blue-600 transition">카메라 연결</button>
            <button 
              onClick={() => setIsRecording(!isRecording)} 
              className={`${isRecording ? 'bg-red-500' : 'bg-green-500'} text-white px-6 py-2 rounded-full font-bold`}
            >
              {isRecording ? "인식 종료 및 결과보기" : "인식 시작"}
            </button>
          </div>
        </div>
      ) : (
        <AnalysisView data={trackingData} onBack={() => setShowAnalysis(false)} />
      )}
      
      {isRecording && <p className="text-sm text-red-500 animate-pulse">● 실시간 물체 추적 중...</p>}
      {!isRecording && trackingData.length > 0 && (
          <button onClick={() => setShowAnalysis(true)} className="bg-indigo-600 text-white px-8 py-3 rounded-lg shadow-lg">
            그래프 분석 및 퀴즈 풀기
          </button>
      )}
    </div>
  );
};

// 4. 분석 화면 컴포넌트 (그래프 + 퀴즈)
const AnalysisView = ({ data, onBack }: { data: any[], onBack: () => void }) => {
  return (
    <div className="w-full max-w-4xl animate-fadeIn">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-4 rounded-xl shadow border">
          <h3 className="font-semibold mb-2">시간-위치 그래프 (s-t)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="t" label={{ value: '시간(s)', position: 'insideBottom', offset: -5 }} /><YAxis label={{ value: '위치(m)', angle: -90, position: 'insideLeft' }} /><Tooltip /><Line type="monotone" dataKey="y" stroke="#8884d8" dot={false} strokeWidth={3} /></LineChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white p-4 rounded-xl shadow border">
          <h3 className="font-semibold mb-2">시간-속도 그래프 (v-t)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="t" /><YAxis /><Tooltip /><Line type="monotone" dataKey="v" stroke="#82ca9d" dot={false} strokeWidth={3} /></LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      
      <div className="bg-yellow-50 p-6 rounded-xl border-2 border-yellow-200 shadow-inner">
        <h3 className="text-lg font-bold mb-4">📝 데이터 분석 퀴즈</h3>
        <p className="mb-4 text-gray-700 font-medium">Q. 분석된 그래프의 모양을 보고, 물체에 작용하는 힘의 방향을 고르세요.</p>
        <div className="grid grid-cols-2 gap-2">
          {['운동 방향과 같음', '운동 방향과 반대', '지구 중심 방향', '없음'].map(opt => (
            <button key={opt} className="bg-white border p-3 rounded hover:bg-blue-50 transition">{opt}</button>
          ))}
        </div>
      </div>
      
      <button onClick={onBack} className="mt-6 text-gray-500 underline">다시 측정하기</button>
    </div>
  );
};

export default MotionMain;