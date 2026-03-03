// components/programs/element-battle/types.ts

// 원소 타입 정의
export type ElementType = 'metal' | 'non-metal' | 'noble-gas';

export interface ElementData {
  id: string; // 예: Na, Cl
  name: string; // 예: 나트륨, 염소
  type: ElementType;
  valenceElectrons: number; // 실제 원자가 전자 수 (1~8)
  color: string;
}

// 필드에 배치된 원소의 상태
export interface PlacedElement extends ElementData {
  instanceId: string;
  x: number;
  y: number;
  // 이온 결합 결과로 얻은 전하 (+1, -1 등)
  ionCharge: number; 
  // 공유 결합을 통해 현재 '공유 중'인 전자 쌍의 수
  sharedPairs: number;
  currentConnections: number; // 주변 원소와의 총 결합 수
}

// 결합 정의
export interface Bond {
  id: string; // 두 원자의 좌표 조합으로 생성 (예: "1,2-1,3")
  from: { x: number; y: number; type: ElementType };
  to: { x: number; y: number; type: ElementType };
  type: 'covalent' | 'ionic'; // 결합 종류
}

/**
 * 발견된 화합물 정보
 * 완성된 화합물이 저장소(도감)에 저장될 때 사용됩니다.
 */
export interface DiscoveredCompound {
  formula: string;    // 분자식 (예: H2O)
  name: string;       // 화합물 이름 (예: 물)
  timestamp: number;  // 발견 시각
  atoms: string[];    // 구성 원소 기호 목록
}

export type GridMap = Record<string, PlacedElement>;
export type BondMap = Record<string, Bond>;