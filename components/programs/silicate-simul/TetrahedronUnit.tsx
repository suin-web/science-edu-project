import React, { useMemo, useRef, useEffect } from 'react'; // [수정] useEffect 추가
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { UnitData } from './MineralData';

interface Props {
  data: UnitData;
  isSmashed: boolean;
  scene: any;
  materials: any;
}

const TetrahedronUnit = ({ data, isSmashed, scene, materials }: Props) => {
  const groupRef = useRef<THREE.Group>(null);
  const clonedScene = useMemo(() => scene.clone(), [scene]);

  // [중요] 거시 모형이 이 참조(ref)를 통해 위치를 실시간으로 베껴갑니다.
  useEffect(() => {
    (data as any).currentRef = groupRef;
  }, [data]);

  useFrame(() => {
    if (!groupRef.current) return;
    const targetPos = isSmashed ? data.pos.clone().add(data.fractureVector) : data.pos;
    
    // 복귀 속도 0.05 고정
    const speed = isSmashed ? 0.2 : 0.05; 
    groupRef.current.position.lerp(targetPos, speed);
  });

  return (
    <group ref={groupRef} position={data.pos}>
      <primitive object={clonedScene} />
    </group>
  );
};

export default TetrahedronUnit;