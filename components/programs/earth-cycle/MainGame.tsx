'use client';

import React, { useState, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';

const Sketch = dynamic(() => import('react-p5').then((mod) => mod.default), { ssr: false });

type StageStatus = 'LOCKED' | 'AVAILABLE' | 'COMPLETED';

export default function MainGame() {
  const [currentStage, setCurrentStage] = useState('HUB');
  const [stages, setStages] = useState({
    S1: 'AVAILABLE' as StageStatus,
    S2: 'LOCKED' as StageStatus,
    S3: 'LOCKED' as StageStatus
  });
  
  // 스테이지 1 전용 상태
  const [s1SubStage, setS1SubStage] = useState<'IDLE' | 'QUIZ'>('IDLE');
  const [s1Target, setS1Target] = useState('');
  const [s1Progress, setS1Progress] = useState({ 혼합층: false, 대류권: false });
  const [solarEnergy, setSolarEnergy] = useState(0);

  // 스테이지 2 전용 상태
  const [s2Phase, setS2Phase] = useState<'COOLING' | 'WIND'>('COOLING');
  const [cloudCount, setCloudCount] = useState(0); // 응결된 물방울 수
  const [cloudPos, setCloudPos] = useState({ x: 400, y: 150 }); // 구름 위치
  const [particles, setParticles] = useState<any[]>([]); // 수증기 파티클

  const [isMissionStarted, setIsMissionStarted] = useState(false);

  // 스테이지 2 진입 시 파티클 생성
  useEffect(() => {
    if (currentStage === 'S2' && s2Phase === 'COOLING') {
      const newParticles = Array.from({ length: 20 }, () => ({
        x: Math.random() * 400 + 200,
        y: Math.random() * 150 + 50,
        temp: 100, // 온도가 0이 되면 응결
        size: Math.random() * 10 + 10
      }));
      setParticles(newParticles);
    }
  }, [currentStage, s2Phase]);

  const bgRef = useRef<any>(null);

  const preload = (p5: any) => {
    bgRef.current = p5.loadImage('/images/programs/earth-cycle/background.png');
  };

  const setup = (p5: any, canvasParentRef: Element) => {
    p5.createCanvas(800, 500).parent(canvasParentRef);
  };

  const draw = (p5: any) => {
    if (bgRef.current) {
      p5.background(bgRef.current);
    } else {
      p5.background(30);
    }

    // 1. 허브 상태일 때 아이콘 그리기 (이 부분이 추가되어야 합니다!)
    if (currentStage === 'HUB') {
      drawStageIcons(p5);
    }

    // 2. 스테이지 1 진행 중일 때 퀴즈 타겟 그리기
    if (currentStage === 'S1' && s1SubStage === 'IDLE') {
      p5.push();
      // 혼합층 타겟
      if (!s1Progress.혼합층) {
        drawPulseCircle(p5, 600, 420, "수권");
      }
      // 대류권 타겟
      if (!s1Progress.대류권) {
        drawPulseCircle(p5, 400, 80, "기권");
      }
      p5.pop();
    }

    // --- 스테이지 2 드로잉 ---
    if (currentStage === 'S2') {
      if (s2Phase === 'COOLING') {
        p5.push();
        particles.forEach((p, i) => {
          // 온도가 높으면 빨강, 낮으면 파랑
          const col = p5.lerpColor(p5.color(0, 150, 255), p5.color(255, 50, 0), p.temp / 100);
          p5.fill(col);
          p5.noStroke();
          p5.circle(p.x, p.y, p.size);
          
          // 마우스가 근처에 있으면 냉각
          if (p5.dist(p5.mouseX, p5.mouseY, p.x, p.y) < 40) {
            p.temp = Math.max(0, p.temp - 2);
            if (p.temp === 0 && !p.isCooled) {
                p.isCooled = true;
                setCloudCount(prev => prev + 1);
            }
          }
        });
        p5.pop();

        // 모든 파티클 냉각 시 다음 페이즈
        if (cloudCount >= particles.length && particles.length > 0) {
          setS2Phase('WIND');
          setCloudCount(0); // 리셋 후 다음 단계에서 활용
        }
      }

      if (s2Phase === 'WIND') {
        // 구름 그리기
        p5.push();
        p5.fill(255, 255, 255, 200);
        p5.noStroke();
        p5.ellipse(cloudPos.x, cloudPos.y, 120, 60);
        p5.ellipse(cloudPos.x - 30, cloudPos.y + 10, 80, 50);
        p5.ellipse(cloudPos.x + 30, cloudPos.y + 10, 80, 50);
        p5.pop();
        
        // 산(목표 지점) 가이드
        p5.noFill();
        p5.stroke(0, 255, 0, 150);
        p5.strokeWeight(2);
        p5.rect(100, 200, 150, 100); 
        p5.fill(255);
        p5.noStroke();
        p5.text("목표: 산 정상", 175, 250);
      }
    }
  };

  const mouseDragged = (p5: any) => {
    if (currentStage === 'S2' && s2Phase === 'WIND') {
      // 구름 드래그 로직
      if (p5.dist(p5.mouseX, p5.mouseY, cloudPos.x, cloudPos.y) < 100) {
        setCloudPos({ x: p5.mouseX, y: p5.mouseY });
        
        // 산 영역 도달 체크
        if (p5.mouseX > 100 && p5.mouseX < 250 && p5.mouseY > 200 && p5.mouseY < 300) {
          alert("산 정상에 비가 내리기 시작합니다! 물질 순환이 이어집니다.");
          completeMission('S2');
          setS2Phase('COOLING'); // 초기화
        }
      }
    }
  };

  // 반짝이는 클릭 포인트 함수
  const drawPulseCircle = (p5: any, x: number, y: number, label: string) => {
    p5.fill(255, 255, 0, p5.sin(p5.frameCount * 0.1) * 100 + 150);
    p5.noStroke();
    p5.circle(x, y, 25);
    p5.fill(0);
    p5.textAlign(p5.CENTER, p5.CENTER);
    p5.text("?", x, y);
    p5.fill(255);
    p5.text(label, x, y + 25);
  };

  const drawStageIcons = (p5: any) => {
    drawStageIcon(p5, 550, 400, stages.S1, "수권 미션");
    drawStageIcon(p5, 400, 100, stages.S2, "기권 미션");
    drawStageIcon(p5, 200, 350, stages.S3, "지권 미션");
  };

  const drawStageIcon = (p5: any, x: number, y: number, status: StageStatus, label: string) => {
    p5.push();
    p5.textAlign(p5.CENTER);
    p5.textSize(14);
    if (status === 'LOCKED') {
      p5.fill(50, 50, 50, 200);
      p5.ellipse(x, y, 60, 60);
      p5.fill(255);
      p5.text("🔒", x, y + 7);
    } else if (status === 'AVAILABLE') {
      p5.fill(0, 200, 255, 220);
      p5.stroke(255);
      p5.strokeWeight(2);
      p5.ellipse(x, y, 70, 70);
      p5.noStroke();
      p5.fill(255);
      p5.text("START", x, y + 7);
    } else {
      p5.fill(0, 255, 100, 220);
      p5.ellipse(x, y, 60, 60);
      p5.fill(255);
      p5.text("✅", x, y + 7);
    }
    p5.fill(255);
    p5.text(label, x, y + 55);
    p5.pop();
  };

  const mousePressed = (p5: any) => {
    // 허브에서 스테이지 선택
    if (currentStage === 'HUB') {
      if (p5.dist(p5.mouseX, p5.mouseY, 550, 400) < 35 && stages.S1 === 'AVAILABLE') setCurrentStage('S1');
      if (p5.dist(p5.mouseX, p5.mouseY, 400, 100) < 35 && stages.S2 === 'AVAILABLE') setCurrentStage('S2');
      if (p5.dist(p5.mouseX, p5.mouseY, 200, 350) < 35 && stages.S3 === 'AVAILABLE') setCurrentStage('S3');
    }

    // 스테이지 1 내에서 퀴즈 선택
    if (currentStage === 'S1' && s1SubStage === 'IDLE') {
      if (p5.dist(p5.mouseX, p5.mouseY, 600, 420) < 20 && !s1Progress.혼합층) {
        setS1Target('혼합층');
        setS1SubStage('QUIZ');
      }
      if (p5.dist(p5.mouseX, p5.mouseY, 400, 80) < 20 && !s1Progress.대류권) {
        setS1Target('대류권');
        setS1SubStage('QUIZ');
      }
    }
  };

  const completeMission = (stageId: string) => {
    setStages(prev => {
      const next = { ...prev };
      if (stageId === 'S1') { next.S1 = 'COMPLETED'; next.S2 = 'AVAILABLE'; }
      if (stageId === 'S2') { next.S2 = 'COMPLETED'; next.S3 = 'AVAILABLE'; }
      if (stageId === 'S3') { next.S3 = 'COMPLETED'; }
      return next;
    });
    setCurrentStage('HUB');
    // S1 초기화 (다음에 또 할 수도 있으니)
    setSolarEnergy(0);
    setS1Progress({ 혼합층: false, 대류권: false });
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative border-4 border-slate-700 rounded-2xl overflow-hidden shadow-2xl">
        <Sketch preload={preload} setup={setup} draw={draw} mousePressed={mousePressed} mouseDragged={mouseDragged} />
        
        {/* 1. 상단 정보 바 (미션 시작 후에만 표시) */}
        {currentStage === 'S1' && isMissionStarted && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 w-64 h-8 bg-slate-800 rounded-full border-2 border-slate-600 overflow-hidden z-[60]">
            <div className="h-full bg-gradient-to-r from-yellow-500 to-orange-500 transition-all duration-500"
                 style={{ width: `${solarEnergy}%` }} />
            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white shadow-sm">
              에너지 충전: {solarEnergy}%
            </span>
          </div>
        )}

        {currentStage === 'S2' && isMissionStarted && (
          <div className="absolute top-4 left-4 z-[60] bg-slate-800/80 p-3 rounded-lg border border-blue-400 text-xs text-white">
            {s2Phase === 'COOLING' 
              ? "🧊 마우스로 붉은 수증기를 문질러 열을 방출(응결)시키세요!" 
              : "☁️ 구름을 드래그하여 바람을 타고 산(왼쪽)으로 이동시키세요!"}
          </div>
        )}

        {/* 2. 미션 안내 오버레이 (시작 전) */}
        {currentStage !== 'HUB' && !isMissionStarted && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-10 z-[100]">
            <div className="bg-slate-800 p-8 rounded-2xl border-2 border-blue-400 text-white w-full max-w-md shadow-2xl">
                <h2 className="text-2xl font-black mb-4 text-blue-300 border-b border-slate-600 pb-2">
                    {currentStage === 'S1' ? '수권 미션' : '기권 미션'}
                </h2>
                <p className="text-slate-300 mb-6">
                    {currentStage === 'S1' 
                    ? '수권의 비밀을 풀고 태양 에너지를 확보하세요! 화면의 반짝이는 지점을 찾아 클릭해야 합니다.' 
                    : '기권의 흐름을 조절하세요! 먼저 수증기를 식혀 구름을 만든 뒤 산으로 운반해야 합니다.'}
                </p>
                
                <div className="flex gap-3">
                    <button 
                      onClick={() => setIsMissionStarted(true)} 
                      className="flex-1 bg-blue-600 hover:bg-blue-500 py-3 rounded-xl font-bold transition-transform active:scale-95"
                    >
                      시작하기 🚀
                    </button>
                    <button 
                      onClick={() => { setCurrentStage('HUB'); setIsMissionStarted(false); }} 
                      className="px-6 bg-slate-700 py-3 rounded-xl hover:bg-slate-600 transition-colors"
                    >
                      돌아가기
                    </button>
                </div>
            </div>
          </div>
        )}

        {/* 3. 스테이지 1 전용 퀴즈 팝업 (미션 시작 후) */}
        {currentStage === 'S1' && isMissionStarted && s1SubStage === 'QUIZ' && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-[110]">
            <div className="bg-slate-800 p-8 rounded-2xl border-2 border-orange-400 w-80 shadow-2xl animate-in slide-in-from-bottom-4">
              <h3 className="text-xl font-bold mb-4 text-orange-300">지구 시스템 퀴즈</h3>
              <p className="text-sm mb-4 leading-relaxed text-slate-200">
                {s1Target === '혼합층' 
                  ? "바다의 층상 구조 중, 태양 에너지를 가장 많이 흡수하여 수온이 높고 바람의 영향으로 수온이 일정한 이 층의 이름은?"
                  : "기상 현상이 일어나며 구름이 존재하는 기권의 가장 낮은 층의 이름은?"}
              </p>
              <input 
                autoFocus
                type="text"
                className="w-full p-3 rounded bg-slate-700 text-white mb-4 outline-none focus:ring-2 ring-orange-500"
                placeholder="정답 입력"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const answer = (e.target as HTMLInputElement).value;
                    if (answer === s1Target) {
                      alert("정답입니다! 에너지가 충전됩니다.");
                      const newProgress = { ...s1Progress, [s1Target]: true };
                      setS1Progress(newProgress);
                      setSolarEnergy(prev => prev + 50);
                      setS1SubStage('IDLE');
                      if (newProgress.혼합층 && newProgress.대류권) {
                        setTimeout(() => {
                          alert("에너지 100%! 기권의 문이 열립니다.");
                          completeMission('S1');
                        }, 500);
                      }
                    } else {
                      alert("오답입니다!");
                    }
                    (e.target as HTMLInputElement).value = "";
                  }
                }}
              />
              <button onClick={() => setS1SubStage('IDLE')} className="w-full text-xs text-slate-400 underline">창 닫기</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}