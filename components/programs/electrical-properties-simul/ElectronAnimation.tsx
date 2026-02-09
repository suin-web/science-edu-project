"use client";

import React, { useEffect, useState } from 'react';

type AnimationType = 'solar' | 'usb' | 'led';

interface Props {
  type: AnimationType;
  isEnergyOn: boolean;
}

interface Particle {
  id: number;
  style: React.CSSProperties & { 
    '--pos-x'?: string; 
    '--return-x'?: string; 
    '--target-shift'?: string; 
    '--usb-target-x'?: string; 
    '--usb-target-y'?: string; 
    '--vib-speed'?: string;
    '--bg-color'?: string; 
  }; 
  className: string;
}

const ElectronAnimation = ({ type, isEnergyOn }: Props) => {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    const newParticles: Particle[] = [];
    
    // === [설정값 정의] ===
    const SPEED_CONDUCTOR = '0.1s';    // 도체
    const SPEED_SEMICONDUCTOR = '0.8s'; // 반도체
    const SPEED_INSULATOR = '2.5s';     // 부도체
    const COLOR_OFF = '#64748b';        // OFF 상태 통일 색상

    // [헬퍼 함수] 최소(min) ~ 최대(max) 사이 랜덤 값 반환 (소수점 1자리까지)
    // 예: randomRange(10, 20) -> 10% ~ 20% 사이 좌표
    const randomRange = (min: number, max: number) => {
      return Math.random() * (max - min) + min;
    };

    // =================================================================================
    // 1. 태양 전지판 (Solar)
    // =================================================================================
    if (type === 'solar') {
      const electrodePositions = [6, 17, 29, 41, 53, 64, 76]; 
      const gapPositions = [11.5, 23, 35, 47, 58.5, 70];

      // [ON 상태]
      if (isEnergyOn) {
         for (let i = 0; i < 65; i++) {
            const rand = Math.random();
            let groupType: 'flow' | 'collect' | 'gap';
            if (rand > 0.65) groupType = 'flow';
            else if (rand > 0.3) groupType = 'collect';
            else groupType = 'gap';
            
            let startLeft, returnLeft, targetShift = '0px';
            if (groupType === 'flow') {
                startLeft = 76 + (Math.random() - 0.5) * 2;
                returnLeft = Math.random() * 80 + 5;
                newParticles.push({ id: i, style: { '--pos-x': `${startLeft}%`, '--return-x': `${returnLeft}%`, animationDelay: `-${Math.random() * 2.5}s` }, className: 'solar-circuit-loop' });
            } else if (groupType === 'collect') {
                const targetX = electrodePositions[Math.floor(Math.random() * electrodePositions.length)];
                startLeft = targetX + (Math.random() - 0.5) * 3;
                newParticles.push({ id: i, style: { left: `${startLeft}%`, top: `${Math.random() * 30 + 40}%`, animationDelay: `${Math.random() * 2}s` }, className: 'solar-local-collect' });
            } else {
                const targetX = gapPositions[Math.floor(Math.random() * gapPositions.length)];
                startLeft = targetX + (Math.random() - 0.5) * 3;
                targetShift = Math.random() > 0.5 ? '30px' : '-30px';
                newParticles.push({ id: i, style: { left: `${startLeft}%`, top: `${Math.random() * 30 + 40}%`, '--target-shift': targetShift, animationDelay: `${Math.random() * 2}s` }, className: 'solar-gap-attract' });
            }
         }
      } 
      // [OFF 상태] - 안전 여백(Padding) 적용
      else {
         let pId = 0;
         
         // 1. 전면 전극 (각 라인 위) -> 2개씩
         electrodePositions.forEach(pos => {
             // 2번 반복하여 라인당 2개씩 배치
             for (let k = 0; k < 2; k++) {
                 newParticles.push({
                    id: pId++,
                    style: { 
                        // 좌우로 너무 퍼지지 않게 폭 제한 (1.5%)
                        left: `${pos + (Math.random() - 0.5) * 1.5}%`, 
                        top: `${randomRange(18, 24)}%`, // 상단 유리 아래부터 시작
                        '--vib-speed': SPEED_CONDUCTOR, 
                        '--bg-color': COLOR_OFF,
                        animationDelay: `-${Math.random()}s` 
                    },
                    className: 'thermal-vibration'
                 });
             }
          });

         // 2. 후면 전극 (하단 도체) -> 15개
         for(let i=0; i<15; i++) {
            newParticles.push({
                id: pId++,
                style: { 
                    left: `${randomRange(2, 78)}%`, // 좌우 여백 2%씩 줌 (짤림 방지)
                    top: `${randomRange(86, 95)}%`, // 하단 여백 확보
                    '--vib-speed': SPEED_CONDUCTOR, 
                    '--bg-color': COLOR_OFF,
                    animationDelay: `-${Math.random()}s` 
                },
                className: 'thermal-vibration'
            });
         }

         // 3-1. 반도체 영역 (n형) -> 10개
         for(let i=0; i<10; i++) {
            newParticles.push({
                id: pId++,
                style: { 
                    left: `${randomRange(2, 78)}%`, 
                    top: `${randomRange(27, 50)}%`, // 전극 영역 침범하지 않게 조정
                    '--vib-speed': SPEED_SEMICONDUCTOR, 
                    '--bg-color': COLOR_OFF,
                    animationDelay: `-${Math.random()}s` 
                },
                className: 'thermal-vibration'
            });
         }

          // 3-2. 반도체 영역 (p형) -> 2개
         for(let i=0; i<2; i++) {
            newParticles.push({
                id: pId++,
                style: { 
                    left: `${randomRange(2, 78)}%`, 
                    top: `${randomRange(50, 82)}%`, // 전극 영역 침범하지 않게 조정
                    '--vib-speed': SPEED_SEMICONDUCTOR, 
                    '--bg-color': COLOR_OFF,
                    animationDelay: `-${Math.random()}s` 
                },
                className: 'thermal-vibration'
            });
         }
         
         // 4. 보호 유리 (상단 부도체) -> 4개
         for(let i=0; i<4; i++) {
            newParticles.push({
                id: pId++,
                style: { 
                    left: `${randomRange(2, 78)}%`, 
                    top: `${randomRange(3, 13)}%`, // 상단 여백 2%
                    '--vib-speed': SPEED_INSULATOR, 
                    '--bg-color': COLOR_OFF,
                    animationDelay: `-${Math.random()}s` 
                },
                className: 'thermal-vibration'
            });
         }
      }
    }

    // =================================================================================
    // 2. USB 메모리 (USB)
    // =================================================================================
    else if (type === 'usb') {
      if (isEnergyOn) {
        for (let i = 0; i < 65; i++) {
          const isStorage = Math.random() > 0.4;
          const targetX = Math.random() * 18 + 47; 
          const targetY = Math.random() * 13 + 42;
          newParticles.push({
            id: i,
            style: { animationDelay: `-${Math.random() * 2}s`, top: `${Math.random() * 30 + 37}%`, '--usb-target-x': `${targetX}%`, '--usb-target-y': `${targetY}%` }, 
            className: isStorage ? 'usb-storage-active' : 'usb-io-flow'
          });
        }
      } 
      // [OFF 상태] - 안전 여백 적용
      else {
        let pId = 0;
        
        // 1. 금속 단자 (도체) -> 15개
        // 좌측 끝 0% 대신 2%부터 시작해서 23%까지만 (경계 넘지 않게)
        for(let i=0; i<25; i++) {
            newParticles.push({
                id: pId++,
                style: { 
                    left: `${randomRange(16, 30)}%`, 
                    top: `${randomRange(38, 62)}%`, // 높이 중앙 집중
                    '--vib-speed': SPEED_CONDUCTOR, 
                    '--bg-color': COLOR_OFF,
                    animationDelay: `-${Math.random()}s` 
                },
                className: 'thermal-vibration'
            });
        }

        // 2. 메모리 칩 (반도체) -> 15개
        // 초록색 칩 내부로 한정 (47~60%)
        for(let i=0; i<10; i++) {
            newParticles.push({
                id: pId++,
                style: { 
                    left: `${randomRange(48, 64)}%`, 
                    top: `${randomRange(45, 55)}%`, 
                    '--vib-speed': SPEED_SEMICONDUCTOR, 
                    '--bg-color': COLOR_OFF,
                    animationDelay: `-${Math.random()}s` 
                },
                className: 'thermal-vibration'
            });
        }

        // 3. 플라스틱 몸체 (부도체) -> 5개
        for(let i=0; i<5; i++) {
            // 칩 영역을 피해 배치 (28~45% 또는 65~98%)
            let left;
            if (Math.random() > 0.5) left = randomRange(31, 45);
            else left = randomRange(67, 80); // 끝부분 여백 5%

            newParticles.push({
                id: pId++,
                style: { 
                    left: `${left}%`, 
                    top: `${randomRange(38, 62)}%`, // 몸체 높이 안쪽
                    '--vib-speed': SPEED_INSULATOR, 
                    '--bg-color': COLOR_OFF,
                    animationDelay: `-${Math.random()}s` 
                },
                className: 'thermal-vibration'
            });
        }
      }
    }

    // =================================================================================
    // 3. LED 회로 (LED)
    // =================================================================================
    else if (type === 'led') {
      if (isEnergyOn) {
         for (let i = 0; i < 40; i++) {
            newParticles.push({ id: i, style: { animationDelay: `-${Math.random() * 4}s` }, className: 'led-power-flow' });
         }
      } 
      // [OFF 상태] - 안전 여백 적용
      else {
         let pId = 0;

         // 1-1. 왼쪽 구리선 (도체) -> 5개
         for(let i=0; i<7; i++) {
             newParticles.push({
                 id: pId++,
                 style: { 
                     left: `${randomRange(38, 43)}%`, 
                     top: `${randomRange(62.5, 63.5)}%`, // 전선 얇음
                     '--vib-speed': SPEED_CONDUCTOR, 
                     '--bg-color': COLOR_OFF,
                     animationDelay: `-${Math.random()}s` 
                 },
                 className: 'thermal-vibration'
             });
         }

         // 1-2. 오른쪽 구리선 (도체) -> 5개
         for(let i=0; i<7; i++) {
             newParticles.push({
                 id: pId++,
                 style: { 
                     left: `${randomRange(56.3, 61.7)}%`, 
                     top: `${randomRange(62.5, 63.5)}%`, // 전선 얇음
                     '--vib-speed': SPEED_CONDUCTOR, 
                     '--bg-color': COLOR_OFF,
                     animationDelay: `-${Math.random()}s` 
                 },
                 className: 'thermal-vibration'
             });
         }


         // 2. LED 칩 (반도체) -> 7개
         for(let i=0; i<5; i++) {
             newParticles.push({
                 id: pId++,
                 style: { 
                     left: `${randomRange(47, 53)}%`, 
                     top: `${randomRange(45, 52)}%`, 
                     '--vib-speed': SPEED_SEMICONDUCTOR, 
                     '--bg-color': COLOR_OFF,
                     animationDelay: `-${Math.random()}s` 
                 },
                 className: 'thermal-vibration'
             });
         }

         // 3. 피복 (부도체) -> 6개
         for(let i=0; i<3; i++) {
             newParticles.push({
                 id: pId++,
                 style: { 
                     left: `${randomRange(6, 35)}%`, 
                     top: `${randomRange(62, 64)}%`, 
                     '--vib-speed': SPEED_INSULATOR, 
                     '--bg-color': COLOR_OFF,
                     animationDelay: `-${Math.random()}s` 
                 },
                 className: 'thermal-vibration'
             });
         }

         // 3. 피복 (부도체) -> 6개
         // 양쪽 끝 (2~35%, 65~98%)
         for(let i=0; i<3; i++) {
             newParticles.push({
                 id: pId++,
                 style: { 
                     left: `${randomRange(65, 94)}%`,
                     top: `${randomRange(62, 64)}%`, 
                     '--vib-speed': SPEED_INSULATOR, 
                     '--bg-color': COLOR_OFF,
                     animationDelay: `-${Math.random()}s` 
                 },
                 className: 'thermal-vibration'
             });
         }

         // 4. LED 캡 (부도체) -> 5개
         // 둥근 캡 모양 안쪽으로 (44~56%, 28~38%)
         for(let i=0; i<3; i++) {
             newParticles.push({
                 id: pId++,
                 style: { 
                     left: `${randomRange(44, 56)}%`, 
                     top: `${randomRange(35, 38)}%`, 
                     '--vib-speed': SPEED_INSULATOR, 
                     '--bg-color': COLOR_OFF,
                     animationDelay: `-${Math.random()}s` 
                 },
                 className: 'thermal-vibration'
             });
         }
      }
    }

    setParticles(newParticles);
  }, [type, isEnergyOn]);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-50">
      <style>{`
        /* 공통: 열운동 */
        @keyframes vibration {
          0% { transform: translate(0, 0); }
          25% { transform: translate(-1px, 1px); }
          50% { transform: translate(1px, -1px); }
          75% { transform: translate(-0.5px, -1px); }
          100% { transform: translate(0, 0); }
        }
        .thermal-vibration {
          position: absolute;
          width: 6px; height: 6px;
          border-radius: 50%;
          opacity: 0.8;
          box-shadow: none;
          background-color: var(--bg-color); 
          /* 중앙 정렬 보정: 좌표가 점의 중심이 되도록 */
          transform: translate(-50%, -50%);
          animation: vibration var(--vib-speed) infinite linear;
        }

        /* 기존 ON 애니메이션 스타일들 (변경 없음) */
        @keyframes solarCollect {
          0% { opacity: 0; transform: scale(0.5); }
          20% { opacity: 1; transform: scale(1); background-color: #fbbf24; }
          80% { top: 23%; opacity: 1; transform: scale(1); background-color: #fbbf24; }
          100% { top: 19%; opacity: 0; transform: scale(1.5); background-color: #fde047; } 
        }
        .solar-local-collect {
          position: absolute; width: 8px; height: 8px; border-radius: 50%; background-color: #fbbf24;
          animation: solarCollect 1s infinite ease-out; 
        }
        @keyframes solarGapAttract {
          0% { opacity: 0; transform: scale(0.5); margin-left: 0; }
          20% { opacity: 1; transform: scale(1); background-color: #fbbf24; }
          60% { top: 35%; margin-left: 0; opacity: 1; }
          90% { top: 17%; margin-left: var(--target-shift); opacity: 1; transform: scale(1); background-color: #fbbf24; }
          100% { top: 17%; margin-left: var(--target-shift); opacity: 0; transform: scale(1.5); background-color: #fde047; }
        }
        .solar-gap-attract {
          position: absolute; width: 7px; height: 7px; border-radius: 50%; background-color: #fbbf24;
          animation: solarGapAttract 1.8s infinite ease-out; 
        }
        @keyframes solarLoop {
          0% { top: 70%; left: var(--pos-x); opacity: 0; transform: scale(0.5); }
          40% { top: 30%; left: var(--pos-x); opacity: 1; transform: scale(1); background-color: #fbbf24; }
          45% { top: 20%; left: var(--pos-x); background-color: #60a5fa; } 
          55% { top: 20%; left: calc(100% - 90px); } 
          70% { top: 50%; left: calc(100% - 90px); background-color: #fde047; box-shadow: 0 0 10px gold; transform: scale(1.5); } 
          75% { top: 60%; left: calc(100% - 90px); background-color: #60a5fa; box-shadow: none; transform: scale(1); }
          85% { top: 88%; left: calc(100% - 90px); }
          95% { top: 88%; left: var(--return-x); opacity: 1; }
          100% { top: 88%; left: var(--return-x); opacity: 0; transform: scale(1); }
        }
        .solar-circuit-loop {
          position: absolute; width: 8px; height: 8px; border-radius: 50%; background-color: #fbbf24;
          animation: solarLoop 3s infinite linear;
        }
        @keyframes usbWrite {
          0% { left: -5%; opacity: 0; } 10% { opacity: 1; }
          40% { left: 40%; top: 50%; background-color: #60a5fa; }
          70% { left: var(--usb-target-x); top: var(--usb-target-y); background-color: #4ade80; box-shadow: 0 0 8px #4ade80; transform: scale(1); }
          90% { left: var(--usb-target-x); top: var(--usb-target-y); opacity: 1; transform: scale(1.3); }
          100% { left: var(--usb-target-x); top: var(--usb-target-y); opacity: 0; transform: scale(0.5); }
        }
        @keyframes usbPass {
            0% { left: -5%; opacity: 1; } 40% { left: 25%; top: 50%; } 80% { left: 45%; top: 50%; opacity: 1; } 100% { left: 55%; top: 50%; opacity: 0; }
        }
        .usb-storage-active {
          position: absolute; width: 7px; height: 7px; border-radius: 50%; background-color: #60a5fa;
          animation: usbWrite 2s infinite ease-out;
        }
        .usb-io-flow {
          position: absolute; width: 7px; height: 7px; border-radius: 50%; background-color: #60a5fa;
          animation: usbPass 1.5s infinite linear;
        }
        @keyframes ledFlowRight {
          0% { left: -5%; top: 63%; opacity: 1; } 30% { left: 45%; top: 63%; }
          40% { left: 45%; top: 45%; background-color: #60a5fa; box-shadow: none; }
          45% { left: 50%; top: 45%; background-color: #fde047; box-shadow: 0 0 15px #fde047; transform: scale(1.8); } 
          50% { left: 55%; top: 45%; background-color: #60a5fa; box-shadow: none; transform: scale(1); }
          60% { left: 55%; top: 63%; } 100% { left: 105%; top: 63%; opacity: 1; }
        }
        .led-power-flow {
          position: absolute; width: 9px; height: 9px; border-radius: 50%; background-color: #3b82f6; 
          animation: ledFlowRight 3s infinite linear; 
        }
      `}</style>

      {particles.map((p) => (
        <div key={p.id} className={p.className} style={p.style} />
      ))}
    </div>
  );
};

export default ElectronAnimation;