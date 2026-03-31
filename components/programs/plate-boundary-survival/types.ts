// 플레이어의 핵심 자원 상태
export interface GameResources {
  gold: number;   // 자금
  pop: number;    // 인구
  tech: number;   // 연구 포인트
}

// 건물 건설 시 매 턴 얻거나 잃는 자원
export interface BuildingProduction {
  pop: number;
  gold: number;
  tech: number;
}

// 건물 정보 타입
export interface Building {
  id: string;
  name: string;
  type: 'basic' | 'special'; // 기본 건물인지, 하이리스크 하이리턴 특수 건물인지
  requirement?: 'volcano' | 'coast' | 'post_volcano'; // 특정 지형 조건 (선택 사항)
  cost: number;       // 건설 비용
  refund: number;     // 철거 시 환급 비용 (일반적으로 50%)
  production: BuildingProduction;
  description: string;
}

// 방어 기술 타입 (Lv.0 포함)
export interface Technology {
  level: 0 | 1 | 2 | 3;
  name: string;
  cost: number;       // 해금 비용 (Lv.0은 0)
  effect: string;     // UI에 표시될 기술 효과 설명
}

// 찬스 카드 효과 타입 분류
export type CardEffectType = 
  | 'add_gold' 
  | 'add_pop' 
  | 'add_tech' 
  | 'change_building' 
  | 'steal_gold' 
  | 'protect_building';

// 찬스 카드 정보 타입
export interface ChanceCard {
  id: string;
  name: string;
  probability: number; // 뽑힐 확률 (%)
  effectType: CardEffectType;
  value: number;       // 효과 수치 (예: 1000G 획득이면 1000)
  description: string;
}

// gameConfig.json 전체를 아우르는 최상위 타입
export interface GameConfig {
  initialResources: GameResources & { maxTurn: number };
  buildings: Building[];
  technologies: {
    earthquake: Technology[];
    volcano: Technology[];
  };
  chanceCards: ChanceCard[];
}