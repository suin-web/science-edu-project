// components/programs/element-battle/utils.ts

/**
 * 두 원소가 이온 결합이 가능한지 확인
 * 금속(0개 목표) + 비금속(8개 목표) 조합인지 체크
 */
export const checkIonicBond = (cardA: any, cardB: any) => {
  if (cardA.type === 'metal' && cardB.type === 'non-metal') {
    // 금속이 전자를 다 주고 비금속이 8개를 채울 수 있는 조합인가?
    // 실제 게임 로직: 금속의 원자가 전자 + 비금속의 원자가 전자 = 8 (또는 합쳐서 안정화)
    const total = cardA.valenceElectrons + cardB.valenceElectrons;
    return total === 8 || cardA.valenceElectrons === 1; // 단순화된 규칙
  }
  return false;
};

/**
 * 특수 분자 콤보 확인 (H2O, NaCl 등)
 * 현재 필드에 있는 카드들의 기호를 조합하여 체크
 */
export const findSpecialCombo = (cards: any[], comboRules: any) => {
  const currentSymbols = cards.map(c => c.symbol).sort();
  
  for (const combo of comboRules.specialCombos) {
    const required = Object.entries(combo.required).flatMap(([symbol, count]) => 
      Array(count).fill(symbol)
    ).sort();

    if (JSON.stringify(currentSymbols) === JSON.stringify(required)) {
      return combo;
    }
  }
  return null;
};