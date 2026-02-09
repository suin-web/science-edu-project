import * as THREE from 'three';

export const SNAP_POINTS = [
  new THREE.Vector3(-1, 1, 1),
  new THREE.Vector3(-1, -1, -1),
  new THREE.Vector3(1, -1, 1),
  new THREE.Vector3(1, 1, -1),
];

export interface UnitData {
  id: string;
  position: THREE.Vector3;
}

const isPointOccupied = (point: THREE.Vector3, allUnits: UnitData[], activeId: string) => {
  const DISTANCE_THRESHOLD = 0.5;
  for (const unit of allUnits) {
    if (unit.id === activeId) continue;
    for (const p of SNAP_POINTS) {
      const otherOxygenPos = p.clone().add(unit.position);
      if (point.distanceTo(otherOxygenPos) < DISTANCE_THRESHOLD) return true;
    }
  }
  return false;
};

/**
 * [해결] 프리셋 구조체 보호 로직 추가
 */
export const getSnappedPosition = (
  activeId: string,
  currentPos: THREE.Vector3,
  allUnits: UnitData[],
  isConnected: boolean
): THREE.Vector3 | null => {
  // 1. 현재 드래그 중인 유닛이 프리셋(id에 'preset' 포함)이면 스냅 로직을 아예 실행하지 않음
  if (activeId.includes('preset')) return null;

  const SNAP_THRESHOLD = isConnected ? 1.2 : 0.7;

  for (const unit of allUnits) {
    if (unit.id === activeId) continue;
    
    // 2. 바닥에 놓인 대상 유닛이 프리셋 구조체의 일부라면 스냅 대상에서 제외
    // 이렇게 해야 사용자가 직접 조립 중인 유닛이 프리셋에 달라붙지 않습니다.
    if (unit.id.includes('preset')) continue;

    if (currentPos.distanceTo(unit.position) < 1.8) return null;

    for (const p1 of SNAP_POINTS) {
      const worldP1 = p1.clone().add(unit.position);
      for (const p2 of SNAP_POINTS) {
        const worldP2 = p2.clone().add(currentPos);
        if (worldP1.distanceTo(worldP2) < SNAP_THRESHOLD) {
          if (isPointOccupied(worldP1, allUnits, activeId)) continue;
          return worldP1.clone().sub(p2);
        }
      }
    }
  }
  return null;
};

// 광물 구조 판정 로직
export const checkMineralStructure = (units: UnitData[]) => {
  const count = units.length;
  if (count === 0) return null;

  let connections = 0;
  for (let i = 0; i < units.length; i++) {
    for (let j = i + 1; j < units.length; j++) {
      if (units[i].position.distanceTo(units[j].position) < 3.0) connections++;
    }
  }

  if (count === 1) return 'olivine';
  if (count >= 3 && connections >= 2) return 'pyroxene';
  if (count >= 6 && connections >= 6) return 'amphibole';
  if (count >= 10 && connections >= 12) return 'mica';
  if (count >= 15 && connections >= 30) return 'quartz';
  return null;
};

// 프리셋 로직 (기존과 동일)
export const getMineralPreset = (id: string): THREE.Vector3[] => {
  const presets: Record<string, THREE.Vector3[]> = {
    olivine: [new THREE.Vector3(0, 0, 0)],
    pyroxene: [new THREE.Vector3(0, 0, 0), new THREE.Vector3(2.5, 2, 0), new THREE.Vector3(5, 4, 0)],
    amphibole: [
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(2.5, 2, 0), new THREE.Vector3(5, 4, 0),
      new THREE.Vector3(0, 4, 0), new THREE.Vector3(2.5, 6, 0), new THREE.Vector3(5, 8, 0)
    ]
  };
  return presets[id] || [new THREE.Vector3(0, 0, 0)];
};