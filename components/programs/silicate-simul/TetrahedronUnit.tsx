import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useGLTF, useCursor } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getSnappedPosition } from './AssemblyLogic';

interface UnitProps {
  id: string;
  initialPosition: [number, number, number];
  showFace: boolean;
  allUnits: any[];
  updateUnitPosition: (id: string, pos: THREE.Vector3) => void;
  onRemove: () => void;
  controlsRef: React.RefObject<any>;
}

const TetrahedronUnit = ({ 
  id, 
  initialPosition, 
  showFace, 
  allUnits, 
  updateUnitPosition, 
  onRemove, 
  controlsRef 
}: UnitProps) => {
  const groupRef = useRef<THREE.Group>(null);
  const [position, setPosition] = useState(new THREE.Vector3(...initialPosition));
  const [scale, setScale] = useState(1); // 쓰레기통 애니메이션용 크기 상태
  const [hovered, setHovered] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  
  const { camera } = useThree();
  useCursor(hovered);

  // 카드 덱에서 추가된 광물 구조체인지 확인 (분해 방지용)
  const isPreset = id.includes('preset');

  // 1. 모델 및 원본 재질 로드
  const { scene, materials } = useGLTF('/models/silicate-simul/tetrahedron.glb') as any;

  const glassMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({ 
    color: '#88ccff', 
    transparent: true, 
    opacity: 0.2, 
    transmission: 0.5,
    depthWrite: false 
  }), []);

  // 2. 모델 원본 색상 유지 및 Faces 가시성 제어
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.traverse((obj: any) => {
        if (obj.isMesh) {
          if (obj.name === 'Atom_Structure') {
            obj.material = materials.Default || obj.material;
            obj.visible = true;
          } else if (obj.name === 'Faces') {
            obj.material = glassMaterial;
            obj.visible = showFace;
          }
        }
      });
    }
  }, [showFace, scene, materials, glassMaterial]);

  // 3. 드래그 시작 시 OrbitControls 비활성화
  const handlePointerDown = (e: any) => {
    e.stopPropagation();
    if (controlsRef.current) controlsRef.current.enabled = false;
  };

  // 4. 드래그 종료: 쓰레기통 삭제 및 스냅 판정
  const handlePointerUp = () => {
    if (controlsRef.current) controlsRef.current.enabled = true;
    
    // 쓰레기통 삭제 판정 (Y축 범위 확장 및 X축 기준)
    if (position.x > 9 && position.y < 3 && position.y > -3) {
      onRemove();
      return;
    }

    // 프리셋 구조체는 개별 스냅 결합을 건너뛰어 형태 유지
    if (isPreset) {
      updateUnitPosition(id, position);
      setScale(1);
      return;
    }

    // 중복 결합 방지가 강화된 스냅 로직 호출
    const snappedPos = getSnappedPosition(id, position, allUnits, isConnected);
    
    if (snappedPos) {
      setPosition(snappedPos);
      updateUnitPosition(id, snappedPos);
      setIsConnected(true);
    } else {
      setIsConnected(false);
      updateUnitPosition(id, position);
    }
    setScale(1); // 크기 원상복구
  };

  // 5. 드래그 이동 및 쓰레기통 애니메이션
  const handlePointerMove = (e: any) => {
    if (e.buttons === 1 && controlsRef.current && !controlsRef.current.enabled) {
      const vector = new THREE.Vector3(
        (e.clientX / window.innerWidth) * 2 - 1,
        -(e.clientY / window.innerHeight) * 2 + 1,
        0.5
      ).unproject(camera);
      
      const dir = vector.sub(camera.position).normalize();
      const dist = -camera.position.z / dir.z;
      const newPos = camera.position.clone().add(dir.multiplyScalar(dist));
      const targetPos = new THREE.Vector3(newPos.x, newPos.y, 0);
      
      setPosition(targetPos);

      // 쓰레기통 근처로 가면 작아지는 연출 (X 좌표 8 이상부터)
      if (targetPos.x > 8 && targetPos.y < 3 && targetPos.y > -3) {
        const newScale = Math.max(0.3, 1 - (targetPos.x - 8) * 0.3);
        setScale(newScale);
      } else {
        setScale(1);
      }
    }
  };

  return (
    <group 
      ref={groupRef} 
      position={position}
      scale={scale} //
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <primitive object={scene.clone()} />
    </group>
  );
};

export default TetrahedronUnit;