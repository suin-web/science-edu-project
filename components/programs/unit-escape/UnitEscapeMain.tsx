"use client";

import React, { useState } from 'react';
// 친구와 약속한 폴더 구조에 따라 컴포넌트들을 불러옵니다.
import IntroScreen from './IntroScreen';
import StageOne from './StageOne';     // 단계 1: 현장 조사 (탐색)
import StageTwo from './StageTwo';     // 단계 2: 표준 선별 (선별)
import StageThree from './StageThree'; // 단계 3: 단위 융합 (조합)
import StageFour from './StageFour';   // 단계 4: 정밀 제어 (변환)
import OutroScreen from './OutroScreen';

// 브릿지 화면을 포함한 상태 타입 정의
type GameState = 'intro' | 'bridge' | 'stage1' | 'stage2' | 'stage3' | 'stage4' | 'outro';

export default function UnitEscapeMain() {
  const [gameState, setGameState] = useState<GameState>('intro');
  const [nextStage, setNextStage] = useState<GameState>('stage1'); // 다음에 진입할 단계
  const [message, setMessage] = useState('시스템 접속 중...');
  const [isError, setIsError] = useState(false);
  const [shake, setShake] = useState(false);

  // 모든 스테이지에서 공통으로 사용할 알림 함수
  const notify = (msg: string, error: boolean = false) => {
    setMessage(msg);
    setIsError(error);
    if (error) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  };

  // 단계별 시나리오 텍스트 데이터 (브릿지 화면용)
  const bridgeContent: Record<string, { title: string; desc: string }> = {
    stage1: {
      title: "단계 1: 현장 조사",
      desc: "가장 먼저 흩어져있는 단위들을 수집해야합니다.\n\n연구소의 가전제품과 서류 등의 숫자 뒤에 숨은\n여러가지 단위들을 찾아보세요!"
    },
    stage2: {
      title: "단계 2: 표준 선별",
      desc: "수집한 데이터에는 너무 다양한 단위들이 있어서\n이해하기 어렵습니다.\n\n가장 기본이 되는 단위인 '기본 단위'만을 골라서\n시스템에 입력하세요."
    },
    stage3: {
      title: "단계 3: 단위 융합",
      desc: "시스템이 일부 복구되었습니다.\n\n이제 시스템을 더 발전시키기 위해\n기본 단위들을 조합하여 '유도 단위'를 만드세요."
    },
    stage4: {
      title: "단계 4: 정밀 제어",
      desc: "마지막 단계입니다.\n\n복구된 단위들을 실제 장치에 적용하기 위해\n단위에 따른 수치를 알맞게 변환해 보세요."
    }
  };

  // 브릿지 화면으로 이동하며 이전 메시지를 초기화하는 함수
  const goToBridge = (target: GameState) => {
    setNextStage(target);
    setGameState('bridge');
    setMessage(''); // 이전 단계 메시지 잔상 제거
    setIsError(false);
  };

  // 상단 바에 표시될 진행률 계산
  const getProgress = () => {
    const currentLevel = gameState === 'bridge' ? nextStage : gameState;
    
    switch (currentLevel) {
      case 'intro': return '0%';
      case 'stage1': return '0%';
      case 'stage2': return '25%';
      case 'stage3': return '50%';
      case 'stage4': return '75%';
      case 'outro': return '100%';
      default: return '0%';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto my-10 min-h-[650px] bg-slate-950 text-slate-100 rounded-2xl shadow-2xl border border-slate-800 overflow-hidden flex flex-col">
      
      {/* 1. 상단 헤더: 프로젝트 "SI" 컨셉 반영 */}
      <div className="bg-slate-900 p-4 border-b border-slate-700 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse"></div>
          <span className="font-mono text-sm text-slate-400 font-bold tracking-tighter uppercase">
            SI 복구 프로젝트
          </span>
        </div>
        <div className="text-blue-400 font-bold text-sm">
          복구 진행률: {getProgress()}
        </div>
      </div>

      {/* 2. 메인 콘텐츠 영역 */}
      <div className="flex-1 p-8 flex flex-col">
        
        {/* 인트로: 시나리오 도입 */}
        {gameState === 'intro' && (
          <IntroScreen onStart={() => goToBridge('stage1')} />
        )}

        {/* 브릿지: 단계 사이 시나리오 창 */}
        {gameState === 'bridge' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center animate-fade-in">
            <h2 className="text-blue-500 font-mono mb-2 tracking-widest uppercase text-xs">Transmission Received</h2>
            <h1 className="text-4xl font-black mb-6">{bridgeContent[nextStage as string]?.title}</h1>
            <p className="text-slate-400 mb-10 max-w-md leading-relaxed text-lg whitespace-pre-wrap">
              {bridgeContent[nextStage as string]?.desc}
            </p>
            <button 
              onClick={() => setGameState(nextStage)} 
              className="px-12 py-4 bg-blue-600 rounded-xl font-bold text-xl hover:bg-blue-500 transition-all shadow-lg shadow-blue-900/20"
            >
              임무 시작
            </button>
          </div>
        )}

        {/* 단계 1: 현장 조사 (StageOne.tsx로 이름 변경됨) */}
        {gameState === 'stage1' && (
          <StageOne 
            onSuccess={() => goToBridge('stage2')} 
            notify={notify}
            message={message}
            isError={isError}
            shake={shake}
          />
        )}

        {/* 단계 2: 표준 선별 (StageTwo.tsx) */}
        {gameState === 'stage2' && (
          <StageTwo 
            onSuccess={() => goToBridge('stage3')} 
            notify={notify}
            message={message}
            isError={isError}
            shake={shake}
          />
        )}

        {/* 단계 3: 단위 융합 (StageThree.tsx) */}
        {gameState === 'stage3' && (
          <StageThree 
            onSuccess={() => goToBridge('stage4')} 
            notify={notify}
            message={message}
            isError={isError}
            shake={shake}
          />
        )}

        {/* 단계 4: 정밀 제어 (StageFour.tsx) */}
        {gameState === 'stage4' && (
          <StageFour 
            onSuccess={() => setGameState('outro')} 
            notify={notify}
            message={message}
            isError={isError}
            shake={shake}
          />
        )}

        {/* 아웃트로: 성공 리포트 */}
        {gameState === 'outro' && (
          <OutroScreen onRestart={() => setGameState('intro')} />
        )}
      </div>
    </div>
  );
}