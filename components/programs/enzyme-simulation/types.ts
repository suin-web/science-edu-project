export type EnzymeType = '1' | '2' | '3';

export interface Enzyme {
  id: string;
  name: string;
  type: EnzymeType;
  image: string;
  reduction: number; //활성화에너지를 얼마나 낮출 것인가
}

export interface FloatingEnzyme extends Enzyme { //유영하는 엔자임
  instanceId: string;  //유영하는 엔자임 각각의 고유 아이디
  x: number;
  y: number;
  vx: number;
  vy: number;  //위치와 속도
}

export interface Substrate {
  id: string;
  type: EnzymeType;
  status: 'reactant' | 'product';  //반응물과 생성물의 상태 관리
  image: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  boundEnzyme: Enzyme | null;  //현재 기질에 결합된 효소 저장
  products: string[];  //반응물 이미지 경로
  baseEa: number;
}