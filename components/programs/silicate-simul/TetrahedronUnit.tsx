import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { UnitData } from './MineralData';

interface Props {
  data: UnitData;
  scene: any;
  materials: any;
  progressRef: React.MutableRefObject<number>; // [추가] 마스터 진행률
}

const TetrahedronUnit = ({ data, scene, materials, progressRef }: Props) => {
  const groupRef = useRef<THREE.Group>(null);
  const clonedScene = useMemo(() => scene.clone(), [scene]);

  useMemo(() => {
    clonedScene.traverse((obj: any) => {
      if (obj.isMesh) {
        if (obj.name.toLowerCase().includes('face')) {
          obj.visible = true;
          obj.material.transparent = true;
          obj.material.opacity = 0.2;
          obj.material.depthWrite = false;
          obj.material.color = new THREE.Color('#94a3b8');
        } else {
          obj.material = materials.Default || obj.material;
        }
      }
    });
  }, [clonedScene, materials]);

  useFrame(() => {
    if (!groupRef.current) return;
    
    // [핵심 해결책] 스스로 속도를 계산하지 않고, 마스터 진행률(0.0 ~ 1.0)을 곱해서 절대 좌표를 구합니다.
    const p = progressRef.current;
    groupRef.current.position.copy(data.pos).addScaledVector(data.fractureVector, p);
  });

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} />
    </group>
  );
};

export default TetrahedronUnit;