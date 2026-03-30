'use client';

import React, { useState } from 'react';

// 새로 만든 컴포넌트들
import VideoAnalyzer from './VideoAnalyzer';
import AnalysisForm from './AnalysisForm';
import ResultFeedback from './ResultFeedback'; // 최종 결과 화면 (아직 안 만듦)
import ConsentForm from './ConsentForm'; // 동의 폼 추가

// 물체 좌표와 시간을 담을 타입 (Main 파일에도 선언)
interface PathPoint {
  x: number;
  y: number;
  time: number; // 실험 시작 후 경과 시간 (s)
}

// 프로그램의 진행 단계를 정의해 둡니다.
type Step = 'READY' | 'CONSENT' | 'CAMERA_SETUP' | 'TRACKING' | 'ANALYSIS' | 'RESULT';

export default function MotionTrackerMain() {
  // 현재 어느 단계인지 상태를 관리합니다. 처음엔 'READY(시작 전)' 상태예요.
  const [currentStep, setCurrentStep] = useState<Step>('READY');
  // 최종 좌표 데이터 저장 상태 (PathPoint[] 타입으로 변경) ✨
  const [finalPath, setFinalPath] = useState<PathPoint[]>([]); 

  // 다음 단계로 넘어가는 함수
  const handleNextStep = (nextStep: Step) => {
    setCurrentStep(nextStep);
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-6 bg-white rounded-3xl shadow-xl border border-gray-100 animate-fade-in-down">
      
      {/* 1. 프로그램 헤더 (제목 및 성취기준) */}
      <header className="mb-10 border-b pb-5">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              운동 상태 실험 도우미📸
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              [10통과1-03-03] 중력의 작용으로 인한 지구 표면과 지구 주위의 다양한 운동을 설명할 수 있다.
            </p>
          </div>
        </div>
      </header>

      {/* 2. 단계별 화면 보여주기 (조건부 렌더링) */}
      <main className="min-h-[550px] flex flex-col items-center justify-center bg-gray-50 rounded-2xl p-8 border border-gray-100">
        
        {/* 시작 화면 */}
        {currentStep === 'READY' && (
          <div className="text-center space-y-8 animate-fade-in-up">
            <h2 className="text-2xl font-semibold text-gray-800">실험을 시작할 준비가 되셨나요?</h2>
            <p className="text-lg text-gray-500 max-w-md mx-auto leading-relaxed">
              카메라를 연결하거나 실험 동영상을 업로드하여 물체의 궤적을 추적하고 분석해 봅시다. 밝고 뚜렷한 색상의 공을 준비해 주세요!
            </p>
            <button 
              onClick={() => handleNextStep('CONSENT')}
              className="px-10 py-4 bg-blue-600 text-white rounded-xl font-semibold text-lg hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/40"
            >
              실험 시작하기
            </button>
          </div>
        )}

        {/* 동의 화면 */}
        {currentStep === 'CONSENT' && (
          <ConsentForm 
            onConsent={() => handleNextStep('CAMERA_SETUP')}
            onCancel={() => handleNextStep('READY')}
          />
        )}

        {/* 카메라 세팅 및 궤적 추적 화면 (VideoAnalyzer가 두 단계를 모두 처리함) */}
        {(currentStep === 'CAMERA_SETUP' || currentStep === 'TRACKING') && (
          <VideoAnalyzer 
            currentStep={currentStep}
            onTargetSelected={(x, y) => {
              // 사용자가 타겟 좌표를 지정할 때 색상도 이미 추출되었으므로 다음 단계로 진행
              handleNextStep('TRACKING'); 
            }}
            onTrackingComplete={(path) => {
              console.log("최종 궤적 데이터:", path); 
              setFinalPath(path); 
              handleNextStep('ANALYSIS');
            }}
            onTrackingError={() => {
              // 에러 발생 시 다시 카메라 세팅 단계로 돌려보냄
              handleNextStep('CAMERA_SETUP'); 
            }}
          />
        )}

        {/* 분석 및 표/그래프 작성 양식 화면 (AnalysisForm) */}
        {currentStep === 'ANALYSIS' && (
          <AnalysisForm 
            path={finalPath} // 전체 배열을 그대로 전달! ✨
            onComplete={() => handleNextStep('RESULT')} 
          />
        )}

        {/* 최종 결과 및 피드백 화면 (ResultFeedback 컴포넌트 자리) */}
        {currentStep === 'RESULT' && (
          <ResultFeedback 
            path={finalPath} 
            onRestart={() => {
              // 처음부터 다시 시작할 때 데이터 초기화 ✨
              setFinalPath([]);
              handleNextStep('READY');
            }} 
          />
        )}

      </main>
    </div>
  );
}