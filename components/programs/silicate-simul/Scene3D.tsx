import React, { useState, Suspense, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';
import TetrahedronUnit from './TetrahedronUnit';
import { checkMineralStructure, getMineralPreset, UnitData } from './AssemblyLogic';

interface Scene3DProps {
  showFace: boolean;
  onUnlock: (id: string) => void;
  presetToSpawn: string | null;
  clearPreset: () => void;
}

const Scene3D = ({ showFace, onUnlock, presetToSpawn, clearPreset }: Scene3DProps) => {
  const [units, setUnits] = useState<UnitData[]>([{ id: 'unit-0', position: new THREE.Vector3(0, 0, 0) }]);
  const controlsRef = useRef<any>(null);

  useEffect(() => {
    if (presetToSpawn) {
      const offsets = getMineralPreset(presetToSpawn);
      const maxX = units.length > 0 ? Math.max(...units.map(u => u.position.x)) : 0;
      
      // [해결 4] 프리셋으로 추가된 유닛들은 id에 'preset' 키워드를 넣어 분해 로직에서 제외 가능
      const newUnits = offsets.map((pos, i) => ({
        id: `preset-${presetToSpawn}-${Date.now()}-${i}`,
        position: pos.clone().add(new THREE.Vector3(maxX + 7, 0, 0))
      }));

      setUnits(prev => [...prev, ...newUnits]);
      if (controlsRef.current) {
        controlsRef.current.object.position.z += 5;
        controlsRef.current.update();
      }
      clearPreset();
    }
  }, [presetToSpawn, clearPreset, units]);

  // 단위체 추가 버튼 클릭 시 (겹침 방지를 위해 랜덤 오프셋 적용)
  const addUnit = () => {
    const randomX = (Math.random() - 0.5) * 4;
    const randomY = 5 + (Math.random() * 2);
    const newUnit = { 
      id: `unit-${Date.now()}`, 
      position: new THREE.Vector3(randomX, randomY, 0) 
    };
    setUnits(prev => [...prev, newUnit]);
  };

  const handleUpdateUnit = (id: string, pos: THREE.Vector3) => {
    setUnits(prev => prev.map(u => u.id === id ? { ...u, position: pos } : u));
  };

  const handleRemoveUnit = (id: string) => {
    setUnits(prev => prev.filter(u => u.id !== id));
  };

  // 실시간 광물 구조 판정
  useEffect(() => {
    const mineralId = checkMineralStructure(units);
    if (mineralId) {
      onUnlock(mineralId);
    }
  }, [units, onUnlock]);

return (
    <div className="w-full h-full relative">
      <Canvas camera={{ position: [0, 0, 15], fov: 40 }}>
        <ambientLight intensity={1.0} />
        <pointLight position={[10, 10, 10]} intensity={1.2} />
        <Environment preset="city" />
        <Suspense fallback={null}>
          {units.map((unit) => (
            <TetrahedronUnit
              key={unit.id}
              {...unit}
              initialPosition={unit.position.toArray()}
              showFace={showFace}
              allUnits={units}
              updateUnitPosition={handleUpdateUnit}
              onRemove={() => handleRemoveUnit(unit.id)}
              controlsRef={controlsRef}
            />
          ))}
        </Suspense>
        <OrbitControls ref={controlsRef} makeDefault />
      </Canvas>

      {/* [해결 2] 쓰레기통 위치 조정 (카드 덱 위로 이동) */}
      <div className="absolute bottom-[280px] right-10 z-10 pointer-events-none group">
        <div className="w-24 h-24 rounded-full border-2 border-dashed border-white/20 bg-white/5 backdrop-blur-md flex flex-col items-center justify-center transition-all duration-500 group-hover:border-red-500/40">
          <div className="w-8 h-10 border-2 border-white/20 rounded-sm mb-1 group-hover:border-red-500/40" />
          <span className="text-[10px] text-white/30 font-bold tracking-widest">TRASH</span>
        </div>
      </div>

      {/* 조작 버튼 영역 */}
      <div className="absolute top-24 right-8 z-10 flex flex-col gap-4">
        <button 
          onClick={addUnit}
          className="px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-bold shadow-2xl transition-all active:scale-95 border border-white/20 font-sans"
        >
          + 단위체 추가하기
        </button>
        
        <button 
          onClick={() => setUnits([{ id: `unit-manual-${Date.now()}`, position: new THREE.Vector3(0, 0, 0) }])}
          className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white/50 hover:text-white/80 rounded-xl text-xs transition-all border border-white/5 font-sans"
        >
          조립판 비우기
        </button>
      </div>
    </div>
  );
};

export default Scene3D;