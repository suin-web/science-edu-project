"use client";

import React, { useState, useEffect } from 'react';
import IntroScreen from './IntroScreen';
import StageOne from './StageOne';
import StageTwo from './StageTwo';
import StageThree from './StageThree';
import StageFour from './StageFour';
import OutroScreen from './OutroScreen';

type GameState = 'intro' | 'bridge' | 'stage1' | 'stage2' | 'stage3' | 'stage4' | 'outro';

export default function UnitEscapeMain() {
  const [gameState, setGameState] = useState<GameState>('intro');
  const [nextStage, setNextStage] = useState<GameState>('stage1');
  const [message, setMessage] = useState('시스템 접속 중...');
  const [isError, setIsError] = useState(false);
  const [shake, setShake] = useState(false);

  const [scale, setScale] = useState(1);
  const BASE_WIDTH = 900;
  const BASE_HEIGHT = 830;

  useEffect(() => {
    const updateScale = () => {
      // 💡 모바일 환경을 고려해 여백 계산을 조금 더 안전하게 변경했습니다.
      const availableWidth = window.innerWidth - 16; 
      const availableHeight = window.innerHeight - 32;

      const scaleX = availableWidth / BASE_WIDTH;
      const scaleY = availableHeight / BASE_HEIGHT;

      const newScale = Math.min(scaleX, scaleY, 1);
      setScale(newScale);
    };

    window.addEventListener('resize', updateScale);
    updateScale();

    return () => {
      window.removeEventListener('resize', updateScale);
    };
  }, []);

  const notify = (msg: string, error: boolean = false) => {
    setMessage(msg);
    setIsError(error);
    if (error) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  };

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

  const goToBridge = (target: GameState) => {
    setNextStage(target);
    setGameState('bridge');
    setMessage('');
    setIsError(false);
  };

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
    // 💡 1. 최상위 래퍼: 가로 스크롤을 완전히 차단 (overflow-hidden)
    <div className="w-full flex justify-center items-center py-4 overflow-hidden min-h-screen">
      
      {/* 💡 2. 투명 컨테이너: 축소된 '실제 배율 크기'만큼만 공간을 차지하여 레이아웃 붕괴 방지 */}
      <div 
        className="relative"
        style={{ 
          width: `${BASE_WIDTH * scale}px`, 
          height: `${BASE_HEIGHT * scale}px` 
        }}
      >
        {/* 💡 3. 실제 프로그램 창: 기준점(transformOrigin)을 'top left'로 설정해 투명 컨테이너 안에 딱 맞게 끼워넣음 */}
        <div 
          className="absolute top-0 left-0 bg-slate-950 text-slate-100 rounded-2xl shadow-2xl border border-slate-800 flex flex-col overflow-hidden"
          style={{
            width: `${BASE_WIDTH}px`,
            height: `${BASE_HEIGHT}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left'
          }}
        >
          {/* 상단 헤더 */}
          <div className="bg-slate-900 p-4 border-b border-slate-700 flex justify-between items-center shrink-0">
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

          {/* 메인 콘텐츠 영역 */}
          <div className="flex-1 p-8 flex flex-col relative overflow-hidden">
            {gameState === 'intro' && <IntroScreen onStart={() => goToBridge('stage1')} />}
            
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

            {gameState === 'stage1' && <StageOne onSuccess={() => goToBridge('stage2')} notify={notify} message={message} isError={isError} shake={shake} />}
            {gameState === 'stage2' && <StageTwo onSuccess={() => goToBridge('stage3')} notify={notify} message={message} isError={isError} shake={shake} />}
            {gameState === 'stage3' && <StageThree onSuccess={() => goToBridge('stage4')} notify={notify} message={message} isError={isError} shake={shake} />}
            {gameState === 'stage4' && <StageFour onSuccess={() => setGameState('outro')} notify={notify} message={message} isError={isError} shake={shake} />}
            {gameState === 'outro' && <OutroScreen onRestart={() => setGameState('intro')} />}
          </div>
        </div>
      </div>
    </div>
  );
}