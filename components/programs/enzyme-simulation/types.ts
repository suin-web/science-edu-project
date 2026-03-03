// types.ts
export interface Enzyme {
  id: string;
  name: string;
  shape: string;
  image: string;
  reduction: number;
}

export interface FloatingEnzyme extends Enzyme {
  instanceId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface Substrate {
  id: string;
  type: 'square' | 'star' | 'triangle';
  status: 'reactant' | 'product';
  image: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  boundEnzyme: Enzyme | null;
  products: string[];
}