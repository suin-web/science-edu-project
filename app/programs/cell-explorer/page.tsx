'use client'

import { useState, Suspense, useRef, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, ContactShadows, PerspectiveCamera, Environment, PresentationControls, Center, Html, Hud, Line } from '@react-three/drei'
import Image from 'next/image'

import { Model as PlantCell } from '@/components/programs/cell-explorer/Plantcell'
import { Model as LipidLayer } from '@/components/programs/cell-explorer/Cellmembrane'
import { Model as AnimalCell } from '@/components/programs/cell-explorer/Animalcell'

const ORGANELLE_DATA: Record<string, { title: string; desc: string }> = {
  nucleus: { title: "핵", desc: "유전물질인 DNA가 있으며 세포의 생명 활동을 조절한다." },
  ribosome: { title: "라이보솜", desc: "아미노산을 연결해 단백질을 합성한다." },
  er: { title: "소포체", desc: "리보솜에서 합성한 단백질을 운반하는 통로 역할을 한다." },
  golgi: { title: "골지체", desc: "세포에서 합성한 단백질을 세포 밖으로 분비하는 데 관여한다." },
  mitochondria: { title: "마이토콘드리아", desc: "생명활동에 필요한 에너지를 생성하는 세포 호흡이 일어난다." },
  membrane: { title: "세포막", desc: "주변 환경과 세포를 구분하는 경계이며, 세포 안팎의 물질 출입을 조절한다." },
  chloroplast: { title: "엽록체", desc: "빛에너지를 흡수해 포도당을 합성하는 광합성이 일어난다." },
  lysosome: { title: "리소좀", desc: "세포 내 소화를 담당하며 노폐물을 분해한다." },
  phospholipid: { title: "인지질", desc: "세포막의 기본 구성 성분으로, 친수성 머리와 소수성 꼬리 구조를 가집니다." }
};

export default function CellExplorerPage() {
  const [selected, setSelected] = useState<string | null>(null)
  const [activeOrganelle, setActiveOrganelle] = useState<string | null>(null)
  const [isDetailView, setIsDetailView] = useState(false)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const [hoveredCell, setHoveredCell] = useState<string | null>(null)
  const orbitRef = useRef<any>(null)

  const handleMouseMove = (e: React.MouseEvent) => {
    setMousePos({ x: e.clientX, y: e.clientY })
  }

  useEffect(() => {
    if (selected === null) {
      if (orbitRef.current) orbitRef.current.reset()
      setActiveOrganelle(null)
      setIsDetailView(false)
    }
  }, [selected])

  const handleOrganelleClick = (key: string) => {
    if (!selected) return;
    setActiveOrganelle(key);
    if (key !== 'membrane') setIsDetailView(false);
  };

  const getHeaderTitle = () => {
    if (isDetailView) return "세포막의 구조: 인지질 이중층";
    if (selected === 'animal') return "동물 세포의 구조와 기능";
    if (selected === 'plant') return "식물 세포의 구조와 기능";
    return "세포 탐험가: 세포의 구조와 기능";
  };

  return (
    <div 
      onMouseMove={handleMouseMove}
      className="w-full h-screen bg-slate-50 relative overflow-hidden text-slate-900"
    >
      <Canvas shadows>
        <PerspectiveCamera makeDefault position={[0, 5, 15]} fov={50} />
        <ambientLight intensity={0.8} />
        <spotLight position={[10, 15, 10]} angle={0.3} penumbra={1} castShadow />
        <Environment preset="apartment" />

        <Suspense fallback={
          <Html center>
            <div className="text-xl text-slate-400 font-medium">세포 모델을 불러오는 중...</div>
          </Html>
        }>
          {/* 동물 세포: 정밀뷰일 때 더 작아지고 더 왼쪽으로 이동 */}
          {!isDetailView && (
            <group>
              {(selected === null || selected === 'animal') && (
                <group 
                  position={
                    selected === 'animal' ? [-3, 0, 0] : [-6, -1, 0]
                  } 
                  scale={
                    selected === 'animal' ? 1.5 : 1.4
                  }
                  onPointerOver={() => !selected && setHoveredCell('동물 세포')}
                  onPointerOut={() => setHoveredCell(null)}
                  transition-all duration-1000
                >
                  <PresentationControls global={false} speed={2}>
                    <Center>
                      <group onDoubleClick={(e) => { e.stopPropagation(); setSelected('animal'); setHoveredCell(null);}}>
                        <AnimalCell onOrganelleClick={handleOrganelleClick} />
                      </group>
                    </Center>
                  </PresentationControls>
                </group>
              )}

              {/* 식물 세포: 정밀뷰일 때 숨김 */}
              {(selected === null || selected === 'plant') && (
                <group 
                  position={selected === 'plant' ? [-3, 0, 0] : [5.5, 0, 0]} 
                  scale={selected === 'plant' ? 0.8 : 0.65}
                  onPointerOver={() => !selected && setHoveredCell('식물 세포')}
                  onPointerOut={() => setHoveredCell(null)}
                >
                  <PresentationControls global={false} speed={2}>
                    <Center>
                      <group onDoubleClick={(e) => { e.stopPropagation(); setSelected('plant'); setHoveredCell(null);}}>
                        <PlantCell onOrganelleClick={handleOrganelleClick} />
                      </group>
                    </Center>
                  </PresentationControls>
                </group>
              )}
            </group>
          )}

          {/* 인지질 이중층 정밀 모델: 정밀뷰일 때만 우측에 나타남 */}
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
                  <Center>
                    <LipidLayer />
                  </Center>
                </PresentationControls>
              </group>
            </>
          )}

          <ContactShadows position={[0, -2.5, 0]} opacity={0.2} scale={20} blur={2} far={4.5} />
        </Suspense>

        <OrbitControls ref={orbitRef} makeDefault enableRotate={selected !== null} />
      </Canvas>

      {isDetailView && (
        <div className="absolute top-[40%] left-[4%] z-30 pointer-events-none animate-in fade-in duration-500">
          <Image 
            src="/images/programs/cell-explorer/animal_membrane.png" 
            alt="세포막 정밀 구조" 
            width={350}
            height={95} 
            className="rounded-xl border border-white/50"
          />
        </div>
      )}

      {/*  마우스 커서 근처 도움말 툴팁 UI */}
      {hoveredCell && !selected && (
        <div 
          className="fixed pointer-events-none z-50 px-3 py-1.5 bg-slate-900/80 backdrop-blur-md text-white text-xs font-black rounded-lg shadow-xl flex items-center gap-2 border border-white/20 transition-opacity"
          style={{ left: mousePos.x + 20, top: mousePos.y + 20 }}
        >
          <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />
          {hoveredCell}
        </div>
      )}

      {/* UI 레이어 */}
      <div className="absolute top-20 left-10 pointer-events-none select-none">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 italic">{getHeaderTitle()}</h1>
        <p className="text-slate-500 mt-2 font-medium">
          {isDetailView ? '세포막의 인지질 이중층 구조를 상세히 관찰 중입니다.' : (selected ? '소기관을 클릭하여 기능을 탐색하세요.' : '세포를 선택해 자세히 관찰하세요')}
        </p>
      </div>

      {/* 우측 정보 패널 */}
      <div className={`absolute top-0 right-0 h-full w-96 bg-white/90 backdrop-blur-xl border-l border-slate-200 p-10 shadow-2xl transition-transform duration-500 ease-in-out ${activeOrganelle ? 'translate-x-0' : 'translate-x-full'} z-20`}>
        {activeOrganelle && ORGANELLE_DATA[activeOrganelle] && (
          <div className="mt-16 h-full flex flex-col">
            <span className="text-blue-600 text-xs font-black tracking-widest uppercase">세포의 구조</span>
            <h2 className="text-4xl font-extrabold mt-3 mb-8 text-slate-900 leading-tight">
              {ORGANELLE_DATA[activeOrganelle].title}
            </h2>
            <p className="text-lg leading-relaxed text-slate-600 break-keep font-medium">
              {ORGANELLE_DATA[activeOrganelle].desc}
            </p>

            {/* 세포막 전용 '자세히 보기' 버튼 */}
            {activeOrganelle === 'membrane' && !isDetailView && (
              <button 
                onClick={() => setIsDetailView(true)}
                className="mt-12 w-full py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 hover:-translate-y-1 transition-all flex items-center justify-center gap-2 group"
              >
                정밀 구조 자세히 보기
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </button>
            )}

            {/* 인지질 상세 설명 영역 (정밀 탐색 모드일 때만 나타남) */}
            {isDetailView && (
              <div className="mt-16 border-t border-slate-200 pt-10">
                <span className="text-blue-600 text-xs font-black tracking-widest uppercase mb-6 block">단일 인지질 구조</span>
                
                {/* 사진 및 설명 코드를 여기에 삽입했습니다. */}
                <div className="flex flex-col items-center gap-6">
                  {/* 인지질 하나를 보여주는 one.png 사진 배치 */}
                  <img 
                    src="/images/programs/cell-explorer/one.png" // public 폴더의 one.png 파일을 사용합니다.
                    alt="one.png" 
                    className="w-15 h-auto" // 사진 크기 조정
                  />
                  
                  {/* 사진 아래 인지질 설명글 배치 */}
                  <p className="text-base leading-relaxed text-slate-600 break-keep font-medium text-center">
                    {ORGANELLE_DATA.phospholipid.desc} {/* JSON에서 설명을 가져옵니다. */}
                  </p>
                </div>
              </div>
            )}

            <button onClick={() => setActiveOrganelle(null)} className="mt-auto mb-10 text-sm text-slate-400 hover:text-slate-900 font-semibold underline underline-offset-8">
              설명창 닫기
            </button>
          </div>
        )}
      </div>

      {/* 하단 컨트롤 버튼 */}
      {selected && (
        <button 
          onClick={() => { setSelected(null); setIsDetailView(false); }}
          className="absolute bottom-12 left-1/2 -translate-x-1/2 px-10 py-4 bg-slate-900 text-white rounded-full font-bold shadow-2xl hover:bg-slate-800 transition-all active:scale-95 z-30 flex items-center gap-3"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/></svg>
          처음 화면으로
        </button>
      )}
    </div>
  )
}

function LineConnector({ start, end, color }: { start: [number, number, number], end: [number, number, number], color: string }) {
  return (
    <Line
      points={[start, end]}
      color={color}
      lineWidth={5} // ✅ 선의 굵기 (원하는 만큼 숫자를 키우세요)
      transparent
      opacity={1}   // ✅ 원의 투명도(0.2)와 똑같이 맞춰 일체감을 줍니다
    />
  )
}