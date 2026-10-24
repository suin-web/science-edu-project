'use client';

import { useState } from 'react';
import ConsentForm from './ConsentForm';
import UniformScaleFrame from './UniformScaleFrame';
import VideoAnalyzer from './VideoAnalyzer';
import AnalysisForm from './AnalysisForm';
import ResultFeedback from './ResultFeedback';
import type { AnalysisResult, CaptureResult } from './motionUtils';

type Step = 'READY' | 'CONSENT' | 'CAMERA_SETUP' | 'TRACKING' | 'ANALYSIS' | 'RESULT';

export default function MotionTrackerMain() {
  const [step, setStep] = useState<Step>('READY');
  const [capture, setCapture] = useState<CaptureResult | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);

  const restart = () => {
    setCapture(null);
    setAnalysis(null);
    setStep('READY');
  };

  return (
    <UniformScaleFrame>
    <div className="w-full p-6 bg-white rounded-3xl shadow-xl border border-gray-100 text-gray-900">
      <header className="mb-6 border-b border-gray-200 pb-5">
        <h1 className="text-3xl font-extrabold">운동 상태 실험 도우미</h1>
        <p className="mt-2 text-sm text-gray-600">촬영한 영상에서 물체의 움직임을 찾아보고, 실험 결과를 직접 해석해 보세요.</p>
      </header>
      <main className="min-h-[420px] bg-gray-50 rounded-2xl p-6 border border-gray-100">
        {step === 'READY' && (
          <div className="py-20 text-center space-y-6">
            <h2 className="text-2xl font-bold">물체의 움직임을 직접 분석해 볼까요?</h2>
            <p className="text-gray-600 max-w-xl mx-auto">카메라 또는 실험 동영상을 사용해 물체의 움직임을 추적하고, 일정한 시간 간격의 위치 변화를 비교하고 운동의 특징을 탐구해요. 배경과 색상이 다른 공을 준비하면 좋아요.</p>
            <button className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl" onClick={() => setStep('CONSENT')}>실험 시작하기</button>
          </div>
        )}
        {step === 'CONSENT' && <ConsentForm onConsent={() => setStep('CAMERA_SETUP')} onCancel={() => setStep('READY')} />}
        {(step === 'CAMERA_SETUP' || step === 'TRACKING') && (
          <VideoAnalyzer
            currentStep={step}
            onTargetSelected={() => setStep('TRACKING')}
            onTrackingComplete={result => { setCapture(result); setStep('ANALYSIS'); }}
            onTrackingError={() => setStep('CAMERA_SETUP')}
          />
        )}
        {capture && (step === 'ANALYSIS' || step === 'RESULT') && (
          <div className={step === 'RESULT' ? 'hidden' : ''}><AnalysisForm
            capture={capture}
            onRetry={() => { setCapture(null); setStep('CAMERA_SETUP'); }}
            onComplete={result => { setAnalysis(result); setStep('RESULT'); }}
          /></div>
        )}
        {step === 'RESULT' && capture && analysis && (
          <ResultFeedback capture={capture} analysis={analysis} onRestart={restart} onBack={() => setStep('ANALYSIS')} />
        )}
      </main>
    </div>
    </UniformScaleFrame>
  );
}
