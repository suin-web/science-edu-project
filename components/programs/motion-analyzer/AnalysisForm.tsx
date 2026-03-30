'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';

// Main 파일과 동일하게 PathPoint 타입 정의 ✨
interface PathPoint {
  x: number;
  y: number;
  time: number;
}

interface AnalysisFormProps {
  path: PathPoint[]; // 전체 궤적 배열을 받습니다 ✨
  onComplete: () => void; 
}

// 지원하는 운동 종류 정의 ✨
const MOTION_TYPES = {
  FREE_FALL: '자유 낙하',
  HORIZONTAL_PROJECTILE: '수평으로 던진 물체',
  ACCELERATION_LAW: '가속도 법칙/등가속도 운동',
  PROJECTILE: '포물선 운동',
};

export default function AnalysisForm({ path, onComplete }: AnalysisFormProps) {
  const graphCanvasRef = useRef<HTMLCanvasElement>(null);
  
  // 1. 선택된 운동 상태 관리 (기본값: 자유 낙하) ✨
  const [selectedMotion, setSelectedMotion] = useState(MOTION_TYPES.FREE_FALL);

  // 척도 (Calibration): 1픽셀이 실제 몇 미터(m)인지 설정 (기본값: 100px = 1m)
  const [pxToMeter, setPxToMeter] = useState<number>(0.01);

  // 학생이 표에 입력할 데이터 상태
  const [tableData, setTableData] = useState<any[]>([]);

  // 2. [핵심] 선택된 운동에 따라 표의 헤더와 연산 방식을 동적으로 정의 (useMemo 사용) ✨
  const tableConfig = useMemo(() => {
    // 1차원 운동 (Y축만 분석)
    if (selectedMotion === MOTION_TYPES.FREE_FALL || selectedMotion === MOTION_TYPES.ACCELERATION_LAW) {
      return {
        headers: ['시간 (s)', '연직 위치 (m)', '연직 속도 (m/s)'],
        calculateRow: (p: PathPoint, startPoint: PathPoint, initialTableData: any[]) => {
          // 연직 이동 거리 (y축 변화량) ✨
          const pixelDy = p.y - startPoint.y;
          const positionM = Math.abs(pixelDy * pxToMeter); // 절대값 처리

          // 구간 속도 계산 (이전 데이터가 있을 때만) ✨
          let velocityM_s = '-';
          if (initialTableData.length > 0) {
            const prevRow = initialTableData[initialTableData.length - 1];
            const prevPoint = startPoint.y + (prevRow.rawPixelDy / pxToMeter); // 복원 (정확한 연산을 위해 수정) - 임시
            
            // 이전 데이터의 PathPoint를 찾기 어려우므로, p.time과 p.y를 직접 사용 ✨
            const prevIndex = path.findIndex(pt => pt.time === parseFloat(prevRow.time));
            if (prevIndex !== -1) {
              const prevPt = path[prevIndex];
              const dt = p.time - prevPt.time;
              const dy = p.y - prevPt.y;
              const dist = Math.abs(dy * pxToMeter);
              velocityM_s = (dist / dt).toFixed(2);
            }
          }

          return {
            time: p.time.toFixed(2),
            position: positionM.toFixed(2),
            velocity: '', // 학생 입력 영역 ✨
            rawPixelDy: pixelDy, // 내부 연산용 ✨
          };
        },
      };
    } 
    // 2차원 운동 (X축/Y축 분리 분석) ✨
    else {
      return {
        headers: ['시간 (s)', 'X 위치 (m)', 'Y 위치 (m)', 'X 속도 (m/s)', 'Y 속도 (m/s)'],
        calculateRow: (p: PathPoint, startPoint: PathPoint, initialTableData: any[]) => {
          // X축 이동 거리 (x축 변화량) ✨
          const pixelDx = p.x - startPoint.x;
          const posX_m = Math.abs(pixelDx * pxToMeter);

          // Y축 이동 거리 (y축 변화량) ✨
          const pixelDy = p.y - startPoint.y;
          const posY_m = Math.abs(pixelDy * pxToMeter);

          return {
            time: p.time.toFixed(2),
            posX: posX_m.toFixed(2),
            posY: posY_m.toFixed(2),
            velX: '', // 학생 입력 영역 ✨
            velY: '', // 학생 입력 영역 ✨
          };
        },
      };
    }
  }, [selectedMotion, pxToMeter, path]);


  // 3. 컴포넌트가 켜지거나 운동 종류/척도가 바뀔 때 데이터 샘플링 및 연산
  useEffect(() => {
    if (!path || path.length === 0) return;

    // 일정한 간격으로 5개만 샘플링
    const step = Math.max(1, Math.floor(path.length / 5));
    const sampled = path.filter((_, index) => index % step === 0).slice(0, 5);

    const initialTableData: any[] = [];
    sampled.forEach((p, i) => {
      // 위에서 정의한 연산 방식(tableConfig)을 사용 ✨
      initialTableData.push(tableConfig.calculateRow(p, path[0], initialTableData));
    });

    setTableData(initialTableData);
  }, [path, pxToMeter, tableConfig]); 


  // 4. 표의 빈칸에 값을 입력할 때 상태 업데이트
  const handleInputChange = (index: number, field: string, value: string) => {
    const newData = [...tableData];
    newData[index][field] = value;
    setTableData(newData);
  };

  // 5. Canvas에 시간-위치(s-t) 그래프 그리기 (기존 유지)
  useEffect(() => {
    const canvas = graphCanvasRef.current;
    if (!canvas || !path || path.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const padding = 40;
    const width = canvas.width - padding * 2;
    const height = canvas.height - padding * 2;

    ctx.strokeStyle = '#9ca3af'; // 회색 축
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, canvas.height - padding); // y축 (위치 s)
    ctx.lineTo(canvas.width - padding, canvas.height - padding); // x축 (시간 t)
    ctx.stroke();

    const maxTime = path[path.length - 1].time;
    const maxPixelDist = Math.max(...path.map(p => Math.sqrt(Math.pow(p.x - path[0].x, 2) + Math.pow(p.y - path[0].y, 2))));
    
    ctx.strokeStyle = '#3b82f6'; // 파란색 선
    ctx.lineWidth = 3;
    ctx.beginPath();

    path.forEach((p, index) => {
      const dx = p.x - path[0].x;
      const dy = p.y - path[0].y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      const graphX = padding + (p.time / maxTime) * width;
      const graphY = (canvas.height - padding) - (dist / maxPixelDist) * height;

      if (index === 0) ctx.moveTo(graphX, graphY);
      else ctx.lineTo(graphX, graphY);
    });
    ctx.stroke();

    ctx.fillStyle = '#4b5563';
    ctx.font = '12px Arial';
    ctx.fillText('시간 (s)', canvas.width - padding + 5, canvas.height - padding + 4);
    ctx.fillText('위치 (m)', padding - 15, padding - 10);

  }, [path]);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 animate-fade-in">
      
      <div className="text-center space-y-3">
        <h2 className="text-3xl font-bold text-gray-800 tracking-tight">📊 실험 결과 분석</h2>
        <p className="text-gray-600 text-lg">
          추적된 궤적을 확인하고, 알맞은 표의 양식을 선택해 데이터를 분석해 보세요.
        </p>
      </div>

      {/* 6. [핵심] 운동 종류 선택 탭 UI ✨ */}
      <div className="flex justify-center border-b border-gray-200">
        {Object.values(MOTION_TYPES).map(motionName => (
          <button
            key={motionName}
            onClick={() => setSelectedMotion(motionName)}
            className={`px-6 py-3 font-semibold text-lg transition-colors duration-200 ${
              selectedMotion === motionName
                ? 'text-blue-600 border-b-4 border-blue-600'
                : 'text-gray-500 hover:text-blue-500 border-b-4 border-transparent'
            }`}
          >
            {motionName}
          </button>
        ))}
      </div>

      {/* 척도(Calibration) 설정 영역 */}
      <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex items-center justify-center gap-4">
        <span className="font-semibold text-blue-900">📏 척도 설정 (Calibration) : </span>
        <span className="text-blue-800">화면 상의 100 픽셀(px)은 실제 거리로</span>
        <input 
          type="number" 
          value={pxToMeter * 100} 
          onChange={(e) => setPxToMeter(Number(e.target.value) / 100)}
          className="w-20 text-center px-2 py-1 border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
          step="0.1"
        />
        <span className="text-blue-800">미터(m) 입니다.</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* 왼쪽: Canvas 그래프 영역 (비중 5) ✨ */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-md flex flex-col items-center lg:col-span-5">
          <h3 className="font-bold text-gray-800 mb-4 text-lg">시간-위치 (s-t) 그래프</h3>
          <div className="w-full bg-gray-50 rounded-xl border border-gray-200 p-2">
            <canvas ref={graphCanvasRef} width={400} height={300} className="w-full h-auto bg-white rounded-lg"/>
          </div>
        </div>

        {/* 오른쪽: 속도 계산 표 (비중 7) ✨ */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-md overflow-hidden flex flex-col lg:col-span-7">
          <h3 className="font-bold text-gray-800 mb-4 text-lg">측정 데이터 및 계산</h3>
          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-center border-collapse">
              <thead>
                <tr className="bg-gray-100 text-gray-700">
                  {/* 동적 헤더 출력 ✨ */}
                  {tableConfig.headers.map(header => (
                    <th key={header} className="py-3 px-2 font-semibold text-sm">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableData.length > 0 ? tableData.map((row, index) => (
                  <tr key={index} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="py-4 px-2 font-medium text-gray-800">{row.time}</td>
                    
                    {/* 선택된 운동에 따라 동적 셀 출력 ✨ */}
                    {selectedMotion === MOTION_TYPES.FREE_FALL || selectedMotion === MOTION_TYPES.ACCELERATION_LAW ? (
                      <>
                        <td className="py-4 px-2 font-medium text-blue-600">{row.position}</td>
                        <td className="py-2 px-2">
                          <input 
                            type="number" 
                            value={row.velocity}
                            onChange={(e) => handleInputChange(index, 'velocity', e.target.value)}
                            className="w-full text-center py-2 bg-blue-50 border border-blue-200 rounded-lg transition-all font-bold text-gray-800"
                            placeholder="계산 입력"
                          />
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-4 px-2 font-medium text-blue-600">{row.posX}</td>
                        <td className="py-4 px-2 font-medium text-purple-600">{row.posY}</td>
                        <td className="py-2 px-2">
                          <input type="number" value={row.velX} onChange={(e) => handleInputChange(index, 'velX', e.target.value)} className="w-full text-center py-2 bg-gray-50 border border-gray-200 rounded-lg transition-all font-bold text-gray-800" placeholder="vx 입력"/>
                        </td>
                        <td className="py-2 px-2">
                          <input type="number" value={row.velY} onChange={(e) => handleInputChange(index, 'velY', e.target.value)} className="w-full text-center py-2 bg-purple-50 border border-purple-200 rounded-lg transition-all font-bold text-gray-800" placeholder="vy 입력"/>
                        </td>
                      </>
                    )}
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={tableConfig.headers.length} className="py-8 text-gray-400">궤적 데이터가 없습니다.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* 정답 확인 버튼 */}
      <div className="flex justify-center pt-4">
        <button onClick={onComplete} className="px-10 py-4 bg-indigo-600 text-white rounded-xl font-bold text-lg shadow-lg hover:bg-indigo-700 hover:shadow-xl transition-all">
          입력 완료 및 정답 확인하기
        </button>
      </div>

    </div>
  );
}