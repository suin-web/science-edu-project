import { useState } from 'react';
import { ElementData, PlacedElement, GridMap, Bond, BondMap, DiscoveredCompound } from './types';

export const useGameLogic = () => {
  const [grid, setGrid] = useState<GridMap>({});
  const [bonds, setBonds] = useState<BondMap>({});
  const [score, setScore] = useState(0);
  const [collection, setCollection] = useState<DiscoveredCompound[]>([]);

  // 옥텟 규칙 만족 여부 판정
  const isElementStable = (el: PlacedElement) => {
    if (el.id === 'H') {
      return el.sharedPairs === 1 || el.ionCharge === -1;
    }
    if (el.type === 'noble-gas') return true;

    const effectiveElectrons = el.valenceElectrons - el.ionCharge + el.sharedPairs;
    return effectiveElectrons === 8;
  };

  const placeElement = (x: number, y: number, elementData: ElementData) => {
    if (grid[`${x},${y}`]) return;

    // 1. 변수명 'newElement'를 정확히 명시하고 초기화합니다.
    const newElement: PlacedElement = {
      ...elementData,
      instanceId: Math.random().toString(36).substring(2, 9),
      x,
      y,
      ionCharge: 0,
      sharedPairs: 0,
      currentConnections: 0 // types.ts에 추가된 필드 초기화
    };

    const tempGrid = { ...grid, [`${x},${y}`]: newElement };
    const tempBonds = { ...bonds };

    const neighbors = [
      { nx: x, ny: y - 1 },
      { nx: x, ny: y + 1 },
      { nx: x - 1, ny: y },
      { nx: x + 1, ny: y },
    ];

    neighbors.forEach(({ nx, ny }) => {
      const neighbor = tempGrid[`${nx},${ny}`];
      if (!neighbor) return;

      const bondId = `${Math.min(x, nx)},${Math.min(y, ny)}-${Math.max(x, nx)},${Math.max(y, ny)}`;
      if (tempBonds[bondId]) return;

      let bondType: 'ionic' | 'covalent' | null = null;
      const hasMetal = newElement.type === 'metal' || neighbor.type === 'metal';
      const hasNobleGas = newElement.type === 'noble-gas' || neighbor.type === 'noble-gas';

      if (hasNobleGas) {
        bondType = null;
      } else if (hasMetal) {
        bondType = 'ionic';
      } else {
        bondType = 'covalent';
      }

      if (bondType) {
        // 2. Bond 인터페이스의 'to' 속성은 x, y를 기대하므로 nx, ny를 매핑해줍니다.
        tempBonds[bondId] = {
          id: bondId,
          from: { x, y, type: newElement.type },
          to: { x: nx, y: ny, type: neighbor.type }, // nx -> x, ny -> y 로 수정
          type: bondType,
        };

        if (bondType === 'ionic') {
          if (newElement.type === 'metal') {
            newElement.ionCharge += 1;
            neighbor.ionCharge -= 1;
          } else if (neighbor.type === 'metal') {
            newElement.ionCharge -= 1;
            neighbor.ionCharge += 1;
          }
        } else {
          newElement.sharedPairs += 1;
          neighbor.sharedPairs += 1;
        }
        
        // 연결 수 업데이트
        newElement.currentConnections += 1;
        neighbor.currentConnections += 1;
      }
    });

    setGrid(tempGrid);
    setBonds(tempBonds);

    const newScore = Object.values(tempGrid).filter(el => isElementStable(el)).length;
    setScore(newScore);
  };

  return { grid, bonds, score, collection, placeElement };
};