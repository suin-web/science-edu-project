import React, { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import TetrahedronUnit from './TetrahedronUnit';
import { MINERALS } from './MineralData';

const AnimatedMacroShape = ({ basePos, fractureVec, args, isSmashed, color, shape = 'box', rotation = [0, 0, 0], progressRef }: any) => {
  const ref = useRef<any>(null);

  useFrame(() => {
    if (!ref.current) return;
    
    const p = progressRef.current;
    // 초기 위치에서 파괴 벡터 방향으로 진행률(p)만큼 정확히 이동합니다.
    ref.current.position.copy(basePos).addScaledVector(fractureVec, p);
  });

  return (
    <mesh ref={ref} rotation={rotation as any}>
      {shape === 'box' ? <boxGeometry args={args} /> : <icosahedronGeometry args={args} />}
      <meshStandardMaterial transparent opacity={0.25} color={color} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
};

const SimulatorContent = ({ currentMineral, isSmashed, showMacro }: any) => {
  const { scene, materials } = useGLTF('/models/silicate-simul/tetrahedron.glb') as any;
  const mineralDef = MINERALS[currentMineral];

  // [중요! 마스터 시계] 전체 시뮬레이션의 파괴 진행률 (0.0=결합, 1.0=완전파괴)
  const progressRef = useRef(0);

  // 여기서 단 한 번만 속도 연산을 수행합니다.
  useFrame(() => {
    const target = isSmashed ? 1 : 0;
    const speed = isSmashed ? 0.2 : 0.05; // 복귀 속도 0.05로 통일
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, speed);
  });

  // 흑운모 판상 구조의 육각형 배열에 맞춘 회전값 (Y축으로 30도 회전)

  const sheetRotation = [0, Math.PI / 6, 0];

  return (
    <group rotation={[Math.PI / 8, -Math.PI / 4, 0]}>
      {/* 미시 구조에 마스터 시계 전달 */}
      {mineralDef.units.map(unit => (
        <TetrahedronUnit key={unit.id} data={unit} scene={scene} materials={materials} progressRef={progressRef} />
      ))}

      {showMacro && (
        <group>
          {/* 감람석, 석영 (기존 유지) */}
          {(currentMineral === 'olivine' || currentMineral === 'quartz') && 
            mineralDef.units.map(u => (
              <AnimatedMacroShape key={`macro-${u.id}`} basePos={u.pos} fractureVec={u.fractureVector} args={currentMineral === 'quartz' ? [3.5, 3.5, 3.5] : [3.5, 0]} color={currentMineral === 'quartz' ? '#cbd5e1' : '#84cc16'} shape={currentMineral === 'quartz' ? 'box' : 'sphere'} progressRef={progressRef} />
            ))
          }

          // MineralSimulator.tsx 파일 내 SimulatorContent 컴포넌트 내부

          {/* 휘석(단사슬): [수정] 4개의 기둥 묶음이 한 축(Y)으로 지배적으로 갈라지며 '두 방향 쪼개짐' 시각화 강화 */}
          {currentMineral === 'pyroxene' && (
              <>
                <AnimatedMacroShape basePos={new THREE.Vector3(0, 3, 3)} fractureVec={new THREE.Vector3(0, 10, 1.5)} args={[30, 6, 6]} color="#14b8a6" progressRef={progressRef} />
                <AnimatedMacroShape basePos={new THREE.Vector3(0, 3, -3)} fractureVec={new THREE.Vector3(0, 10, -1.5)} args={[30, 6, 6]} color="#14b8a6" progressRef={progressRef} />
                <AnimatedMacroShape basePos={new THREE.Vector3(0, -3, 3)} fractureVec={new THREE.Vector3(0, -10, 1.5)} args={[30, 6, 6]} color="#14b8a6" progressRef={progressRef} />
                <AnimatedMacroShape basePos={new THREE.Vector3(0, -3, -3)} fractureVec={new THREE.Vector3(0, -10, -1.5)} args={[30, 6, 6]} color="#14b8a6" progressRef={progressRef} />
              </>
          )}

          {/* 각섬석(복사슬): [수정] */}
          {currentMineral === 'amphibole' && (
              <>
                <AnimatedMacroShape basePos={new THREE.Vector3(0, 4, 4)} fractureVec={new THREE.Vector3(0, 10, 1.5)} args={[30, 8, 8]} color="#0d9488" progressRef={progressRef} />
                <AnimatedMacroShape basePos={new THREE.Vector3(0, 4, -4)} fractureVec={new THREE.Vector3(0, 10, -1.5)} args={[30, 8, 8]} color="#0d9488" progressRef={progressRef} />
                <AnimatedMacroShape basePos={new THREE.Vector3(0, -4, 4)} fractureVec={new THREE.Vector3(0, -10, 1.5)} args={[30, 8, 8]} color="#0d9488" progressRef={progressRef} />
                <AnimatedMacroShape basePos={new THREE.Vector3(0, -4, -4)} fractureVec={new THREE.Vector3(0, -10, -1.5)} args={[30, 8, 8]} color="#0d9488" progressRef={progressRef} />
              </>
          )}

          {/* 흑운모(판상): [수정 핵심!] 거시적 모형의 로컬 rotation 속성을 완전히 제거하여 전체 group rotation 내에서 사면체 덩어리와 일치하게 만듭니다. */}
          {currentMineral === 'biotite' && (
              <>
                <AnimatedMacroShape basePos={new THREE.Vector3(0, 6.2, 0)} fractureVec={new THREE.Vector3(15, 0, 0)} args={[19, 6, 20]} rotation={[14.9, 0, 0]} color="#000000" progressRef={progressRef} />
                <AnimatedMacroShape basePos={new THREE.Vector3(0, 0, 0)} fractureVec={new THREE.Vector3(0, 0, 0)} args={[19, 6, 20]} rotation={[14.9, 0, 0]} color="#000000" progressRef={progressRef} />
                <AnimatedMacroShape basePos={new THREE.Vector3(0, -6.2, 0)} fractureVec={new THREE.Vector3(-15, 0, 0)} args={[19, 6, 20]} rotation={[14.9, 0, 0]} color="#000000" progressRef={progressRef} />
              </>
          )}
        </group>
      )}
    </group>
  );
};

export default function MineralSimulator(props: any) {
  return (
    // 1. 하드코딩된 w-[780px] h-[800px] 대신 absolute inset-0 으로 부모 flex 영역 꽉 채우기
    // 2. [&_canvas]:!w-full [&_canvas]:!h-full 클래스로 내부 canvas 크기가 무조건 100%를 유지하도록 강제
    <div className="absolute inset-0 bg-slate-800 shadow-inner overflow-hidden [&_canvas]:!w-full [&_canvas]:!h-full">
      
      <Canvas camera={{ position: [0, 0, 30], fov: 50 }}>
        <ambientLight intensity={1.5} />
        <pointLight position={[10, 15, 10]} intensity={2.0} />
        <Suspense fallback={null}>
          <SimulatorContent {...props} />
        </Suspense>
        <Environment preset="city" />
        
        <OrbitControls 
          target={[0, -2, 0]} 
          makeDefault 
          autoRotate={!props.isSmashed} 
          autoRotateSpeed={0.8} 
          minDistance={10} 
          maxDistance={100} 
        />
      </Canvas>
    </div>
  );
}