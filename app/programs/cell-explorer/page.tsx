'use client'

import { useState, Suspense, useRef, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, ContactShadows, PerspectiveCamera, Environment, PresentationControls, Center, Html, Hud, Line } from '@react-three/drei'
import Image from 'next/image'

import { Model as PlantCell } from '@/components/programs/cell-explorer/Plantcell'
import { Model as LipidLayer } from '@/components/programs/cell-explorer/Cellmembrane'
import { Model as AnimalCell } from '@/components/programs/cell-explorer/Animalcell'

const ORGANELLE_DATA: Record<string, { title: string; desc: string }> = {
  nucleus: { title: "핵", desc: "유전물질인 DNA가 있으며\n세포의 생명 활동을 조절한다." },
  ribosome: { title: "라이보솜", desc: "아미노산을 연결해\n단백질을 합성한다." },
  er: { title: "소포체", desc: "라이보솜에서 합성한 단백질을\n운반하는 통로 역할을 한다." },
  golgi: { title: "골지체", desc: "세포에서 합성한 단백질을\n세포 밖으로 분비하는 데 관여한다." },
  mitochondria: { title: "마이토콘드리아", desc: "생명활동에 필요한 에너지를 생성하는\n세포 호흡이 일어난다." },
  membrane: { title: "세포막", desc: "주변 환경과 세포를 구분하는 경계이며,\n세포 안팎의 물질 출입을 조절한다." },
  chloroplast: { title: "엽록체", desc: "빛에너지를 흡수해 포도당을 합성하는\n광합성이 일어난다." },
  lysosome: { title: "리소좀", desc: "세포 내 소화를 담당하며\n노폐물을 분해한다." },
  phospholipid: { title: "인지질", desc: "세포막의 기본 구성 성분으로,\n친수성 머리와 소수성 꼬리 구조를 가집니다." }
};

export default function CellExplorerPage() {
  const [selected, setSelected] = useState<string | null>(null)
  const [activeOrganelle, setActiveOrganelle] = useState<string | null>(null)
  const [isDetailView, setIsDetailView] = useState(false)
  const orbitRef = useRef<any>(null)

  const steps = [
    { id: 'animal', label: '동물 세포', sub: 'Animal Cell' },
    { id: 'plant', label: '식물 세포', sub: 'Plant Cell' },
  ];

  useEffect(() => {
    setActiveOrganelle(null)
    setIsDetailView(false)
  }, [selected])

  const handleOrganelleClick = (key: string) => {
    setActiveOrganelle(key);
    if (key !== 'membrane') setIsDetailView(false);
  };

  const currentInfo = activeOrganelle ? ORGANELLE_DATA[activeOrganelle] : null;

  return (
    <div className="w-screen min-h-screen pt-23 pb-10 px-4 lg:px-10 bg-gradient-to-br from-slate-200 to-slate-400 font-sans flex items-start justify-center overflow-x-hidden overflow-y-auto">
      
      <div className="w-full max-w-[1400px] flex flex-col lg:flex-row bg-white rounded-[40px] shadow-2xl overflow-hidden border-4 border-white">
        
        {/* [왼쪽 영역] 3D 시뮬레이터 */}
        <div className="relative w-full h-[60vh] lg:h-[850px] lg:flex-1 bg-slate-800 border-r border-slate-700 overflow-hidden">
          
          <Canvas shadows>
            <PerspectiveCamera makeDefault position={[0, 5, 15]} fov={50} />
            <ambientLight intensity={0.8} />
            <spotLight position={[10, 15, 10]} angle={0.3} penumbra={1} castShadow />
            <Environment preset="apartment" />

            <Suspense fallback={<Html center className="text-white">세포 모델을 불러오는 중...</Html>}>
              {/* 정밀 뷰가 아닐 때만 세포 표시 */}
              {!isDetailView && (
                <>
                  {(selected === 'animal' || selected === null) && (
                    <group position={selected === 'animal' ? [-1, 0, 0] : [-5, -1, 0]} scale={selected === 'animal' ? 1.5 : 1.4}>
                      <PresentationControls global={false} speed={2}><Center>
                        <AnimalCell onOrganelleClick={handleOrganelleClick} />
                      </Center></PresentationControls>
                    </group>
                  )}
                  {(selected === 'plant' || selected === null) && (
                    <group position={selected === 'plant' ? [-1, 0, 0] : [5.5, 0, 0]} scale={selected === 'plant' ? 0.8 : 0.65}>
                      <PresentationControls global={false} speed={2}><Center>
                        <PlantCell onOrganelleClick={handleOrganelleClick} />
                      </Center></PresentationControls>
                    </group>
                  )}
                </>
              )}

              {/* 정밀 뷰 모드: 인지질 이중층 및 도식화 HUD */}
              {isDetailView && (
                <>
                  <Hud>
                    <PerspectiveCamera makeDefault position={[0, 0, 15]} />
                    <group>
                      <mesh position={[0, -0.5, -2]}>
                        <ringGeometry args={[6, 6.3, 64]} />
                        <meshBasicMaterial color="#90C3F5FF" transparent opacity={1} />
                      </mesh>
                      <LineConnector start={[-8.5, -1, 0]} end={[-3.8, 3.55, 0]} color="#90C3F5FF" />
                      <LineConnector start={[-8.5, -1.2, 0]} end={[-3.4, -4.8, 0]} color="#90C3F5FF" />
                    </group>
                  </Hud>
                  <group position={[0.3, 0.23, 0]} scale={4.5}>
                    <PresentationControls global={false} speed={3} rotation={[0, Math.PI / 4, 0]}>
                      <Center><LipidLayer /></Center>
                    </PresentationControls>
                  </group>
                </>
              )}
              <ContactShadows position={[0, -2.5, 0]} opacity={0.2} scale={20} blur={2} far={4.5} />
            </Suspense>
            <OrbitControls ref={orbitRef} makeDefault enableRotate={selected !== null} />
          </Canvas>

          {/* 인지질 도식화 이미지 (정밀 뷰 전용) */}
          {isDetailView && (
            <div className="absolute top-[40%] left-[4%] z-30 pointer-events-none">
              <Image src="/images/programs/cell-explorer/animal_membrane.png" alt="도식" width={300} height={80} className="rounded-xl border border-white/30 backdrop-blur-sm" />
            </div>
          )}

          {/* [하단 중앙 버튼 바] */}
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 w-full px-2 z-20">
            <div className="bg-white/90 backdrop-blur-md px-6 py-2 rounded-full border border-slate-200 shadow-lg text-slate-800 font-extrabold text-sm uppercase tracking-wider">
              관찰 모델 선택
            </div>
            <div className="flex items-center justify-center gap-3 bg-white/95 backdrop-blur-md px-6 py-4 rounded-[30px] border border-slate-200 shadow-2xl">
              <button 
                onClick={() => setSelected(null)}
                className={`flex flex-col items-center min-w-[100px] px-4 py-3 rounded-2xl transition-all border-2 ${selected === null ? 'bg-slate-800 border-slate-800 text-white shadow-lg scale-105' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              >
                <span className="font-extrabold text-base">전체 보기</span>
                <span className="text-[10px] mt-0.5 opacity-60">Overview</span>
              </button>
              {steps.map((step) => (
                <button
                  key={step.id}
                  onClick={() => setSelected(step.id)}
                  className={`flex flex-col items-center min-w-[100px] px-4 py-3 rounded-2xl transition-all border-2 ${selected === step.id ? 'bg-blue-600 border-blue-600 text-white shadow-lg scale-105' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                >
                  <span className="font-extrabold text-base">{step.label}</span>
                  <span className="text-[10px] mt-0.5 opacity-80">{step.sub}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* [오른쪽 패널] 정보 표시 영역 */}
        <div className="w-full lg:w-[450px] bg-slate-900 flex flex-col p-10 text-white z-30 shadow-[-10px_0_30px_rgba(0,0,0,0.3)]">
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            <span className="text-blue-400 font-black text-xs tracking-widest uppercase mb-2 block">SKIIT: CELL EXPLORER</span>
            <h2 className="text-3xl lg:text-4xl font-black mb-6 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-300 leading-tight">
              {currentInfo ? currentInfo.title : (selected ? (selected === 'animal' ? '동물 세포' : '식물 세포') : '세포의 구조와 기능')}
            </h2>
            
            <div className="bg-slate-800/80 p-7 rounded-[25px] border border-slate-700 shadow-inner">
              {currentInfo ? (
                <>
                  {currentInfo.desc.split('\n').map((line, idx) => (
                    <p key={idx} className="text-[17px] text-slate-300 leading-relaxed mb-4 last:mb-0 break-keep">
                      {line}
                    </p>
                  ))}
                  
                  {isDetailView && (
                    <div className="mt-8 pt-8 border-t border-slate-700 flex flex-col items-center gap-6 animate-in fade-in duration-700">
                       <Image src="/images/programs/cell-explorer/one.png" alt="인지질" width={80} height={160} className="drop-shadow-2xl" />
                       <div className="text-center">
                          <span className="bg-blue-600/20 text-blue-400 px-3 py-1 rounded-full text-xs font-bold mb-3 inline-block border border-blue-500/30">정밀 구조: 인지질</span>
                          <p className="text-sm text-slate-400 leading-relaxed break-keep">{ORGANELLE_DATA.phospholipid.desc}</p>
                       </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-slate-400 leading-relaxed italic break-keep text-[16px]">
                  {selected 
                    ? "세포 속 소기관을 클릭하여 상세 정보를 확인하세요. 세포막을 클릭하면 더 미시적인 정밀 구조를 관찰할 수 있습니다." 
                    : "비교하고 싶은 세포를 아래 버튼에서 선택하거나, 모델을 더블 클릭하여 상세 모드로 진입하세요."}
                </p>
              )}
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-4">
            {activeOrganelle === 'membrane' && !isDetailView && (
              <button 
                onClick={() => setIsDetailView(true)}
                className="w-full py-5 bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 text-white rounded-2xl font-black text-xl shadow-xl transition-all active:scale-95 flex flex-col items-center"
              >
                <span>🔍 정밀 구조 탐색</span>
                <span className="text-[11px] font-medium opacity-70 mt-1">인지질 이중층 확대 보기</span>
              </button>
            )}
            
            {activeOrganelle && (
              <button 
                onClick={() => setActiveOrganelle(null)}
                className="w-full py-4 border-2 border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-white rounded-xl font-bold transition-all"
              >
                정보 닫기
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function LineConnector({ start, end, color }: { start: [number, number, number], end: [number, number, number], color: string }) {
  return <Line points={[start, end]} color={color} lineWidth={5} transparent opacity={1} />
}