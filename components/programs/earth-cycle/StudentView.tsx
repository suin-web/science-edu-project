'use client';

import React, { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import { createClient } from '@supabase/supabase-js';

const Sketch = dynamic(() => import('react-p5').then((mod) => mod.default), { ssr: false });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL as string,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
);

interface WaterMolecule {
  x: number;
  y: number;
  vx: number;
  vy: number;
  energy: number;
  state: 'LIQUID' | 'GAS';
  stayTime: number;
}

export default function StudentView() {
  const [sunPower, setSunPower] = useState(1);
  const [isRaining, setIsRaining] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<{question: string, answer: string} | null>(null);
  
  const quizTriggeredRef = useRef(false);
  const moleculesRef = useRef<WaterMolecule[]>([]);
  const bgImgRef = useRef<any>(null); // 배경 이미지 객체 저장용 Ref

  useEffect(() => {
    const channel = supabase.channel('water-cycle')
      .on('broadcast', { event: 'ENV_CHANGE' }, ({ payload }) => {
        const { action } = payload;
        if (action === 'SUN_UP') { setSunPower(2); setTimeout(() => setSunPower(1), 5000); }
        if (action === 'PRECIPITATION') { setIsRaining(true); setTimeout(() => setIsRaining(false), 8000); }
        if (action === 'FORCE_QUIZ') triggerQuiz();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const triggerQuiz = () => {
    if (!quizTriggeredRef.current) {
      quizTriggeredRef.current = true;
      setActiveQuiz({
        question: "수증기가 에너지를 방출하며 액체로 변해 구름이 되는 현상은?",
        answer: "응결"
      });
    }
  };

  const setup = (p5: any, canvasParentRef: Element) => {
    p5.createCanvas(700, 480).parent(canvasParentRef);
    
    // 🖼️ 배경 이미지 로드
    bgImgRef.current = p5.loadImage('/images/programs/earth-cycle/background.png');

    moleculesRef.current = Array.from({ length: 30 }, () => ({
      x: p5.random(420, 680), y: p5.random(380, 450), vx: p5.random(-0.8, 0.8), vy: 0, 
      energy: 30, state: 'LIQUID', stayTime: 0
    }));
  };

  const draw = (p5: any) => {
    if (activeQuiz) { p5.noLoop(); return; }
    p5.loop();

    // 🎨 배경 그리기 (이미지 우선, 로딩 전엔 흰색)
    if (bgImgRef.current) {
      p5.background(bgImgRef.current);
    } else {
      p5.background(255);
    }

    const ctx = p5.drawingContext;

    moleculesRef.current.forEach((m) => {
      // 1. 기권 체류 시간 계산 (y < 150)
      if (m.y < 150) m.stayTime++;
      else m.stayTime = 0;

      // 2. 퀴즈 트리거
      if (m.stayTime > 240 && !quizTriggeredRef.current) {
        triggerQuiz();
      }

      updateMolecule(m, p5, ctx);
    });
  };

  const updateMolecule = (m: any, p5: any, ctx: any) => {
    // 에너지 로직
    if (sunPower > 1.5) m.energy = p5.min(m.energy + 0.8, 100);
    else m.energy = p5.max(m.energy - 0.1, 10);
    
    if (m.energy > 92 && m.state === 'LIQUID') m.state = 'GAS';
    if (isRaining && m.y < 150) { m.state = 'LIQUID'; m.energy = 35; }

    p5.push();
    if (m.state === 'GAS') {
      // ☁️ 구름 머무름 로직 (이미지 배경의 구름 위치에 맞춤)
      if (m.y < 60) m.vy = 0.3;
      else if (m.y > 130) m.vy = -0.3;
      else m.vy = p5.lerp(m.vy, p5.random(-0.2, 0.2), 0.1);
      
      m.vx = p5.lerp(m.vx, p5.random(-0.5, 0.5), 0.05);
      
      // 기체 비주얼 효과
      p5.fill(200, 230, 255, 180); 
      ctx.shadowBlur = 15; 
      ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
    } else {
      // 🌊 지표 유출 및 수권 물리 로직
      // 이미지 배경의 산 능선과 일치하도록 Bezier 포인트 유지
      let groundY = m.x < 350 ? p5.bezierPoint(180, 200, 300, 350, m.x / 350) : 450;
      
      if (m.x < 350 && m.y >= groundY - 6) { 
        m.y = groundY - 6; 
        m.vx = 2.5; 
        m.vy = 1.2; 
      } else if (m.y > 450) { 
        m.y = 450; 
        m.vy = 0; 
        m.vx *= 0.8; 
      } else { 
        m.vy = 4; 
      }
      p5.fill(0, 110, 255);
    }
    
    m.x += m.vx; m.y += m.vy;
    
    // 화면 순환 처리
    if (m.x > p5.width) m.x = 0; 
    if (m.x < 0) m.x = p5.width;
    if (m.state === 'GAS' && m.y < 20) m.y = 20;

    // 물 분자 그리기
    p5.noStroke();
    p5.circle(m.x, m.y, 10);
    
    // 에너지 상태바 (작고 깔끔하게)
    p5.fill(255, 0, 0);
    let barWidth = p5.map(m.energy, 0, 100, 0, 12);
    p5.rect(m.x - 6, m.y - 15, barWidth, 2);
    
    p5.pop();
  };

  return (
    <div className="relative flex justify-center items-center rounded-3xl overflow-hidden shadow-2xl bg-white border-[12px] border-slate-100">
      <Sketch setup={setup} draw={draw} />
      
      {activeQuiz && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4">
          <div className="bg-white p-10 rounded-[3rem] shadow-2xl text-center max-w-sm border-b-[10px] border-blue-500 animate-in zoom-in duration-300">
            <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <span className="text-4xl">💡</span>
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-2">지구 시스템 퀴즈</h3>
            <p className="text-slate-600 mb-8 font-medium leading-relaxed">{activeQuiz.question}</p>
            <button 
              onClick={() => { setActiveQuiz(null); quizTriggeredRef.current = false; }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-2xl transition-all active:scale-95 shadow-lg shadow-blue-200"
            >
              정답은 '응결'! 계속하기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}