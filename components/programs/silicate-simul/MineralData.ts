import * as THREE from 'three';

export interface UnitData {
  id: string;
  pos: THREE.Vector3;
  fractureVector: THREE.Vector3;
}

export interface MineralDef {
  id: string;
  name: string;
  desc: string;
  units: UnitData[];
}

// 이전 프로그램의 완벽한 산소 꼭짓점 수학 공식을 다시 도입합니다.
const OFFSET_A = new THREE.Vector3(2, -2, 0);
const OFFSET_B = new THREE.Vector3(2, 2, 0);  
const OFFSET_CHAIN = new THREE.Vector3(0, -2, -2);

const randVec = (power = 8) => new THREE.Vector3((Math.random() - 0.5) * power, (Math.random() - 0.5) * power, (Math.random() - 0.5) * power);

const centerGroup = (units: UnitData[]) => {
  const center = new THREE.Vector3();
  units.forEach(u => center.add(u.pos));
  center.divideScalar(units.length);
  units.forEach(u => u.pos.sub(center));
  return units;
};

// [정밀 수학] 완벽한 지그재그 단사슬 생성
const createSingleChain = (length: number, fracture: THREE.Vector3, idPrefix: string) => {
  const units: UnitData[] = [];
  let currentPos = new THREE.Vector3(0, 0, 0);
  for(let i=0; i<length; i++) {
    units.push({ id: `${idPrefix}_${i}`, pos: currentPos.clone(), fractureVector: fracture });
    currentPos.add(i % 2 === 0 ? OFFSET_A : OFFSET_B);
  }
  return units;
};

// [정밀 수학] 완벽한 육각형 고리 복사슬 생성
const createDoubleChain = (length: number, fracture: THREE.Vector3, idPrefix: string) => {
  const chain1 = createSingleChain(length, fracture, `${idPrefix}_1`);
  const chain2 = chain1.map(u => ({
    ...u, id: u.id.replace('_1_', '_2_'), pos: u.pos.clone().add(OFFSET_CHAIN)
  }));
  return [...chain1, ...chain2];
};

// [정밀 수학] 완벽한 판상(시트) 생성
const createSheet = (chains: number, length: number, fracture: THREE.Vector3, idPrefix: string) => {
  const units: UnitData[] = [];
  for(let i=0; i<chains; i++) {
    let currentPos = new THREE.Vector3(0, i * OFFSET_CHAIN.y, i * OFFSET_CHAIN.z);
    for(let j=0; j<length; j++) {
      units.push({ id: `${idPrefix}_${i}_${j}`, pos: currentPos.clone(), fractureVector: fracture });
      currentPos.add(j % 2 === 0 ? OFFSET_A : OFFSET_B);
    }
  }
  return units;
};

// [정밀 수학] 4방향 100% 공유 망상(석영) 생성
const createQuartz = () => {
  const units: UnitData[] = [];
  const offsets = [OFFSET_A, OFFSET_B, OFFSET_CHAIN, new THREE.Vector3(0, 2, 2), new THREE.Vector3(-2, 2, 0), new THREE.Vector3(-2, -2, 0)];
  let current = [new THREE.Vector3(0,0,0)];
  let added = new Set(['0,0,0']);
  units.push({ id: 'q_0', pos: new THREE.Vector3(0,0,0), fractureVector: randVec(15) });

  let idCount = 1;
  for(let step=0; step<2; step++) {
    let next: THREE.Vector3[] = [];
    for(let pos of current) {
      for(let off of offsets) {
        let nPos = pos.clone().add(off);
        let key = `${nPos.x},${nPos.y},${nPos.z}`;
        if(!added.has(key)) {
          added.add(key);
          next.push(nPos);
          units.push({ id: `q_${idCount++}`, pos: nPos, fractureVector: randVec(15) });
        }
      }
    }
    current = next;
  }
  return units;
};

export const MINERALS: Record<string, MineralDef> = {
  olivine: {
    id: 'olivine', name: '감람석 (독립상)',
    desc: '규산염 사면체들이 산소를 공유하지 않고 뿔뿔이 흩어져 철(Fe)이나 마그네슘(Mg)과 결합한 구조입니다.\n\n특정한 방향으로 약한 결합면이 존재하지 않기 때문에, 망치로 치면 방향성 없이 불규칙하게 [깨짐]이 일어납니다.',
    units: [
      { id: 'o1', pos: new THREE.Vector3(0, 0, 0), fractureVector: randVec(12) },
      { id: 'o2', pos: new THREE.Vector3(6, 4, -4), fractureVector: randVec(12) },
      { id: 'o3', pos: new THREE.Vector3(-6, -4, 4), fractureVector: randVec(12) },
      { id: 'o4', pos: new THREE.Vector3(4, -6, 6), fractureVector: randVec(12) },
      { id: 'o5', pos: new THREE.Vector3(-6, 6, -2), fractureVector: randVec(12) },
    ]
  },
  pyroxene: {
    id: 'pyroxene', name: '휘석 (단사슬)',
    desc: '인접한 사면체와 산소 2개를 공유하여 한 줄의 긴 사슬 모양(단사슬)을 이룹니다.\n\n사슬 내부의 결합은 튼튼하지만, 사슬과 사슬 사이의 결합력은 약합니다. 따라서 타격을 가하면 사슬 방향과 나란한 기둥 모양으로 쩍 갈라지는 [두 방향 쪼개짐]이 나타납니다.',
    units: [
      // 정중앙으로 정렬 후, 파괴 시 양 옆(X축)으로 멀어지도록 배치
      ...centerGroup(createSingleChain(8, new THREE.Vector3(-8, 0, 0), 'p1')).map(u => ({...u, pos: u.pos.add(new THREE.Vector3(-4, 0, 0))})),
      ...centerGroup(createSingleChain(8, new THREE.Vector3(8, 0, 0), 'p2')).map(u => ({...u, pos: u.pos.add(new THREE.Vector3(4, 0, 0))})),
    ]
  },
  amphibole: {
    id: 'amphibole', name: '각섬석 (복사슬)',
    desc: '단사슬 2개가 나란히 결합하여 부분적으로 산소 3개를 공유하는 두꺼운 띠 모양(복사슬)을 이룹니다.\n\n휘석과 마찬가지로 사슬 사이의 결합이 약해 기둥 모양으로 갈라지는 [두 방향 쪼개짐]을 보여줍니다.',
    units: [
      ...centerGroup(createDoubleChain(8, new THREE.Vector3(-8, 0, 0), 'a1')).map(u => ({...u, pos: u.pos.add(new THREE.Vector3(-5, 0, 0))})),
      ...centerGroup(createDoubleChain(8, new THREE.Vector3(8, 0, 0), 'a2')).map(u => ({...u, pos: u.pos.add(new THREE.Vector3(5, 0, 0))})),
    ]
  },
  biotite: {
    id: 'biotite', name: '흑운모 (판상)',
    desc: '산소 3개를 공유하여 2차원의 넓은 육각형 판 모양을 형성합니다.\n\n판 자체는 매우 튼튼하지만, 층간 결합은 매우 약합니다. 망치로 치면 층을 따라 얇게 미끄러지며(Sliding) 벗겨지는 완벽한 [한 방향 쪼개짐]이 관찰됩니다.',
    units: [
      // [피드백 6] 위로 들리지 않고 X, Z축을 따라 앞뒤/좌우로 스르륵 밀려남 (Sliding)
      ...centerGroup(createSheet(4, 6, new THREE.Vector3(8, 0, 8), 'b1')).map(u => ({...u, pos: u.pos.add(new THREE.Vector3(0, 6, 0))})),
      ...centerGroup(createSheet(4, 6, new THREE.Vector3(0, 0, 0), 'b2')),
      ...centerGroup(createSheet(4, 6, new THREE.Vector3(-8, 0, -8), 'b3')).map(u => ({...u, pos: u.pos.add(new THREE.Vector3(0, -6, 0))})),
    ]
  },
  quartz: {
    id: 'quartz', name: '석영 (망상)',
    desc: '모든 산소(4개)를 이웃한 사면체와 100% 공유하여 빈틈없는 3차원 입체 그물망을 이룹니다.\n\n결합력이 모든 방향으로 매우 강하고 약한 면이 없습니다. 망치로 강하게 내리치면 유리창처럼 불규칙하게 파편이 튀며 [깨짐] 현상이 일어납니다.',
    units: centerGroup(createQuartz())
  }
};