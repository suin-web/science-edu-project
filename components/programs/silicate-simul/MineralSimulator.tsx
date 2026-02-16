import React, { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import TetrahedronUnit from './TetrahedronUnit';
import { MINERALS } from './MineralData';

// [수정] rotation 속성 추가: 거시 모형의 각도를 조절하기 위함
// MineralSimulator.tsx 내부
const AnimatedMacroShape = ({ basePos, fractureVec, args, isSmashed, color, shape = 'box', rotation = [0, 0, 0] }: any) => {
  const ref = useRef<any>(null);

  useFrame((state) => {
    if (!ref.current) return;
    
    const target = isSmashed ? basePos.clone().add(fractureVec) : basePos;
    
    // [해결책] lerp 속도를 극단적으로 낮추는 동시에, 
    // 미시 사면체보다 '한 프레임' 늦게 계산되도록 의도적으로 속도를 조절합니다.
    // 0.005는 0.01보다 2배 더 느린 속도입니다.
    const speed = isSmashed ? 0.2 : 0.05; 
    
    ref.current.position.lerp(target, speed);
    
    // 만약 여전히 빠르다면 lerp 대신 아래 방식을 써보세요 (상수 속도 이동)
    // ref.current.position.moveTowards(target, 0.01);
  });

  return (
    <mesh ref={ref} position={basePos} rotation={rotation as any}>
      {shape === 'box' ? <boxGeometry args={args} /> : <icosahedronGeometry args={args} />}
      <meshStandardMaterial transparent opacity={0.3} color={color} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
};

const SimulatorContent = ({ currentMineral, isSmashed, showMacro }: any) => {
  const { scene, materials } = useGLTF('/models/silicate-simul/tetrahedron.glb') as any;
  const mineralDef = MINERALS[currentMineral];

  // 흑운모 판상 구조의 육각형 배열에 맞춘 회전값 (Y축으로 30도 회전)
  const sheetRotation = [0, Math.PI / 6, 0];

  return (
    // 카메라가 보기 편한 기본 각도
    <group rotation={[Math.PI / 8, -Math.PI / 4, 0]}>
      {mineralDef.units.map(unit => (
        <TetrahedronUnit key={unit.id} data={unit} isSmashed={isSmashed} scene={scene} materials={materials} />
      ))}

      {showMacro && (
        <group>
          {/* 감람석, 석영 (기존 유지) */}
          {(currentMineral === 'olivine' || currentMineral === 'quartz') && 
            mineralDef.units.map(u => (
              <AnimatedMacroShape key={`macro-${u.id}`} basePos={u.pos} fractureVec={u.fractureVector} args={currentMineral === 'quartz' ? [3.5, 3.5, 3.5] : [3.5, 0]} isSmashed={isSmashed} color={currentMineral === 'quartz' ? '#cbd5e1' : '#84cc16'} shape={currentMineral === 'quartz' ? 'box' : 'sphere'} />
            ))
          }

          {/* [수정] 휘석(단사슬): 높이(Y)와 폭(X)을 줄여 사슬에 더 밀착되게 조정 */}
          {currentMineral === 'pyroxene' && (
              <>
                <AnimatedMacroShape basePos={new THREE.Vector3(-4.0, 0, 0)} fractureVec={new THREE.Vector3(-8, 0, 0)} args={[18, 6, 5]} isSmashed={isSmashed} color="#14b8a6" />
                <AnimatedMacroShape basePos={new THREE.Vector3(4.0, 0, 0)} fractureVec={new THREE.Vector3(8, 0, 0)} args={[18, 6, 5]} isSmashed={isSmashed} color="#14b8a6" />
              </>
          )}

          {/* [수정] 각섬석(복사슬): 휘석보다 조금 넓지만 기존보다는 타이트하게 조정 */}
          {currentMineral === 'amphibole' && (
              <>
                <AnimatedMacroShape basePos={new THREE.Vector3(-5.0, 0, 0)} fractureVec={new THREE.Vector3(-8, 0, 0)} args={[18, 8, 7]} isSmashed={isSmashed} color="#0d9488" />
                <AnimatedMacroShape basePos={new THREE.Vector3(5.0, 0, 0)} fractureVec={new THREE.Vector3(8, 0, 0)} args={[18, 8, 7]} isSmashed={isSmashed} color="#0d9488" />
              </>
          )}

          {/* [수정] 흑운모(판상): rotation 속성을 추가하여 육각형 구조와 평행하게 맞춤 */}
          {currentMineral === 'biotite' && (
              <>
                <AnimatedMacroShape basePos={new THREE.Vector3(0, 6, 0)} fractureVec={new THREE.Vector3(8, 0, 8)} args={[15, 5.5, 15]} rotation={[15, 0, 0]} isSmashed={isSmashed} color="#fbbf24" />
                <AnimatedMacroShape basePos={new THREE.Vector3(0, 0, 0)} fractureVec={new THREE.Vector3(0, 0, 0)} args={[15, 5.5, 15]} rotation={[15, 0, 0]} isSmashed={isSmashed} color="#fbbf24" />
                <AnimatedMacroShape basePos={new THREE.Vector3(0, -6, 0)} fractureVec={new THREE.Vector3(-8, 0, -8)} args={[15, 5.5, 15]} rotation={[15, 0, 0]} isSmashed={isSmashed} color="#fbbf24" />
              </>
          )}
        </group>
      )}
    </group>
  );
};

export default function MineralSimulator(props: any) {
  return (
    <div className="w-full h-full bg-slate-800 rounded-l-3xl shadow-inner overflow-hidden">
      <Canvas camera={{ position: [0, 8, 35], fov: 45 }}>
        <ambientLight intensity={1.5} />
        <pointLight position={[10, 15, 10]} intensity={2.0} />
        <Suspense fallback={null}>
          <SimulatorContent {...props} />
        </Suspense>
        <Environment preset="city" />
        <OrbitControls makeDefault autoRotate={!props.isSmashed} autoRotateSpeed={0.8} minDistance={10} maxDistance={50} />
      </Canvas>
    </div>
  );
}