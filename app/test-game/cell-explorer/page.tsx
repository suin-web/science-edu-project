'use client'

import { useState, Suspense, useRef, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, ContactShadows, PerspectiveCamera, Environment, PresentationControls, Center } from '@react-three/drei'

import { Model as PlantCell } from '@/components/programs/cell-explorer/Plantcell'
import { Model as LipidLayer } from '@/components/programs/cell-explorer/Cellmembrane'
import { Model as AnimalCell } from '@/components/programs/cell-explorer/Animalcell'

// 소기관 데이터 정의
const ORGANELLE_DATA: Record<string, { title: string; desc: string }> = {
  nucleus: { title: "핵", desc: "유전물질인 DNA가 있으며 세포의 생명 활동을 조절한다." },
  ribosome: { title: "리보솜", desc: "아미노산을 연결해 단백질을 합성한다." },
  er: { title: "소포체", desc: "리보솜에서 합성한 단백질을 운반하는 통로 역할을 한다." },
  golgi: { title: "골지체", desc: "세포에서 합성한 단백질을 세포 밖으로 분비하는 데 관여한다." },
  mitochondria: { title: "미토콘드리아", desc: "생명활동에 필요한 에너지를 생성하는 세포 호흡이 일어난다." },
  membrane: { title: "세포막", desc: "주변 환경과 세포를 구분하는 경계이며, 세포 안팎의 물질 출입을 조절한다." },
  chloroplast: { title: "엽록체", desc: "빛에너지를 흡수해 포도당을 합성하는 광합성이 일어난다." },
  lysosome: { title: "리소좀", desc: "세포 내 소화를 담당하며 노폐물을 분해한다." }
};

export default function CellExplorerPage() {
  const [selected, setSelected] = useState<string | null>(null)
  const [activeOrganelle, setActiveOrganelle] = useState<string | null>(null)
  const orbitRef = useRef<any>(null)

  // 선택 해제 시 카메라 시점 및 소기관 정보 리셋
  useEffect(() => {
    if (selected === null) {
      if (orbitRef.current) orbitRef.current.reset()
      setActiveOrganelle(null)
    }
  }, [selected])

  // 소기관 클릭 핸들러
  const handleOrganelleClick = (key: string) => {
    setActiveOrganelle(key);
  };

  return (
    <div className="w-full h-screen bg-gray-900 relative overflow-hidden">
      <Canvas shadows>
        <PerspectiveCamera makeDefault position={[0, 5, 15]} fov={50} />
        <ambientLight intensity={0.7} />
        <spotLight position={[10, 15, 10]} angle={0.3} penumbra={1} castShadow />
        <Environment preset="city" />

        <Suspense fallback={null}>
          {/* 1. 동물 세포 */}
          {(selected === null || selected === 'animal') && (
            <group position={selected === 'animal' ? [-2, 0, 0] : [-6.5, -2, 0]} scale={selected === 'animal' ? 1.5 : 1.4}>
              <PresentationControls global={false} speed={2}>
                <Center>
                  <group onDoubleClick={(e) => { e.stopPropagation(); setSelected('animal'); }}>
                    <AnimalCell onOrganelleClick={handleOrganelleClick} />
                  </group>
                </Center>
              </PresentationControls>
            </group>
          )}

          {/* 2. 식물 세포 */}
          {(selected === null || selected === 'plant') && (
            <group position={selected === 'plant' ? [-2, 0, 0] : [6, -1.2, 0]} scale={selected === 'plant' ? 0.8 : 0.65}>
              <PresentationControls global={false} speed={2}>
                <Center>
                  <group onDoubleClick={(e) => { e.stopPropagation(); setSelected('plant'); }}>
                    <PlantCell onOrganelleClick={handleOrganelleClick} />
                  </group>
                </Center>
              </PresentationControls>
            </group>
          )}

          {/* 3. 인지질 이중층 */}
          {(selected === null || selected === 'lipid') && (
            <group position={selected === 'lipid' ? [0, 0, 0] : [0, 3.5, 0]} scale={selected === 'lipid' ? 8 : 4.5}>
              <PresentationControls global={false} speed={2}>
                <Center>
                  <group onDoubleClick={(e) => { e.stopPropagation(); setSelected('lipid'); }}>
                    <LipidLayer />
                  </group>
                </Center>
              </PresentationControls>
            </group>
          )}

          <ContactShadows position={[0, -2, 0]} opacity={0.4} scale={20} blur={2.5} far={4.5} />
        </Suspense>

        <OrbitControls ref={orbitRef} makeDefault enableRotate={selected !== null} />
      </Canvas>

      {/* 좌상단 제목 레이어 */}
      <div className="absolute top-10 left-10 text-white pointer-events-none select-none">
        <h1 className="text-3xl font-bold tracking-tight">SKIIT: 세포 구조 탐색기</h1>
        <p className="text-gray-400 mt-2">
          {selected ? '소기관을 클릭하면 상세 설명이 나타납니다.' : '모델을 더블 클릭하여 탐색을 시작하세요.'}
        </p>
      </div>

      {/* 우측 정보 패널 (소기관 클릭 시 나타남) */}
      <div className={`absolute top-0 right-0 h-full w-80 bg-black/60 backdrop-blur-md border-l border-white/10 p-8 text-white transition-transform duration-500 ease-in-out ${activeOrganelle ? 'translate-x-0' : 'translate-x-full'}`}>
        {activeOrganelle && ORGANELLE_DATA[activeOrganelle] && (
          <div className="mt-20">
            <span className="text-blue-400 text-sm font-bold tracking-widest uppercase">Organelle Info</span>
            <h2 className="text-4xl font-bold mt-2 mb-6 border-b border-white/20 pb-4">
              {ORGANELLE_DATA[activeOrganelle].title}
            </h2>
            <p className="text-lg leading-relaxed text-gray-200 break-keep">
              {ORGANELLE_DATA[activeOrganelle].desc}
            </p>
            <button 
              onClick={() => setActiveOrganelle(null)}
              className="mt-10 text-sm text-gray-400 hover:text-white underline underline-offset-4"
            >
              닫기
            </button>
          </div>
        )}
      </div>

      {/* 전체 보기 버튼 */}
      {selected && (
        <button 
          onClick={() => setSelected(null)}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 px-8 py-3 bg-blue-600 text-white rounded-full font-bold shadow-lg hover:bg-blue-500 transition-all active:scale-95 z-10"
        >
          전체 보기로 돌아가기
        </button>
      )}
    </div>
  )
}