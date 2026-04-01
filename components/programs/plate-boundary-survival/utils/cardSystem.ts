export const CHANCE_CARDS = [
  { id: 'gov_fund', name: '정부 재난 지원금', type: 'gold', value: 500, prob: 30, desc: '즉시 자금 +500 G 획득.' },
  { id: 'refugee', name: '대규모 피난민 수용', type: 'pop', value: 200, prob: 20, desc: '즉시 인구 +200 Pop 획득. (다음 턴 수익 -100 G)' },
  { id: 'geologist', name: '천재 지질학자 초빙', type: 'tech', value: 50, prob: 15, desc: '즉시 연구 포인트 +50 Pts 획득.' },
  { id: 'rebuild', name: '용도 변경 특례법', type: 'util', value: 0, prob: 15, desc: '건물 철거 페널티 없이 즉시 교체 가능.' },
  { id: 'steal', name: '국제 구호 기금 강제 징수', type: 'attack', value: 300, prob: 10, desc: '가장 자금이 많은 타 플레이어의 자금 300 G 강제 징수.' },
  { id: 'shield', name: '1회용 티타늄 방어막', type: 'defense', value: 0, prob: 10, desc: '재해 발생 시 지정한 건물 1개의 파괴 무효화.' }
];

export const drawChanceCard = () => {
  const rand = Math.random() * 100;
  let sum = 0;
  for (const card of CHANCE_CARDS) {
    sum += card.prob;
    if (rand <= sum) return card;
  }
  return CHANCE_CARDS[0];
};

// 💡 pattern 속성 추가: A(진짜 전조), B(가짜 전조), C(기습)
export const DISASTER_POOL = {
  peace: { type: 'peace', pattern: 'none', title: '맨틀의 휴식', desc: '평화로운 턴입니다. 아무 일도 일어나지 않습니다.', hazard: 'none' },
  earthquake: {
    foreshadows: [
      { type: 'foreshadow', pattern: 'A', title: '전조: 지하수의 이상 변화 (지권→수권)', desc: '지하수 수위가 급변합니다. 불안감으로 모든 플레이어 건물 건설 비용 +10%.', hazard: 'earthquake' },
      { type: 'foreshadow', pattern: 'B', title: '전조: 동물들의 떼죽음 (지권→생명과학권)', desc: '지진파를 감지한 동물들이 이상 행동을 보입니다. 이번 턴 인구 증가율 0.', hazard: 'earthquake' }
    ],
    main: { type: 'main', pattern: 'A', title: '메인: 규모 8.0 강진 (지권)', desc: '보존형, 수렴형 경계 강타! 내진 설계(Lv.2이상)가 없다면 해당 지역 건물 50% 파괴.', hazard: 'earthquake' },
    surprise: { type: 'main', pattern: 'C', title: '기습 메인: 규모 7.5 강진 (지권)', desc: '전조 없이 들이닥친 기습 지진! 내진 설계(Lv.2이상)가 없다면 해당 지역 건물 50% 파괴.', hazard: 'earthquake' },
    aftermaths: [
      { type: 'aftermath', pattern: 'A', title: '여파: 거대 지진 해일 (지권→수권)', desc: '바다를 공유하는 모든 플레이어의 해안 무역항 파괴 및 인구 감소.', hazard: 'earthquake' }
    ]
  },
  volcano: {
    foreshadows: [
      { type: 'foreshadow', pattern: 'A', title: '전조: 지표면 팽창 (지권)', desc: '마그마 상승으로 땅이 부풀어 오릅니다. 화산 지대 인구 증가율 0 (대피 시작).', hazard: 'volcano' },
      { type: 'foreshadow', pattern: 'B', title: '전조: 화산 가스 누출 (지권→기권)', desc: '유독 가스가 퍼집니다. 화산 지대 인구 -50명 감소.', hazard: 'volcano' }
    ],
    main: { type: 'main', pattern: 'A', title: '메인: 대규모 폭발 (지권)', desc: '화산 폭발! 대피소(Lv.2이상)가 없다면 반경 내 초토화 및 인구 급감.', hazard: 'volcano' },
    surprise: { type: 'main', pattern: 'C', title: '기습 메인: 대규모 폭발 (지권)', desc: '전조 없이 터진 화산 폭발! 대피소(Lv.2이상)가 없다면 반경 내 초토화 및 인구 급감.', hazard: 'volcano' },
    aftermaths: [
      { type: 'aftermath', pattern: 'A', title: '여파: 화산재와 태양빛 차단 (기권→생명과학권)', desc: '다음 턴 모든 플레이어 인구 증가 -50%, 수익 -30% (정화망 제외).', hazard: 'volcano' }
    ]
  }
};

export const generateDisasterDeck = () => {
  const deck = Array(15).fill(DISASTER_POOL.peace); 
  
  // A패턴 (정직): 2턴(전조A) -> 3턴(메인A) -> 4턴(여파A)
  deck[1] = DISASTER_POOL.earthquake.foreshadows[0]; 
  deck[2] = DISASTER_POOL.earthquake.main;
  deck[3] = DISASTER_POOL.earthquake.aftermaths[0];

  // B패턴 (가짜): 6턴(전조B) -> 7턴(평온) -> 8턴(평온)
  deck[5] = DISASTER_POOL.volcano.foreshadows[1]; 

  // C패턴 (기습): 11턴(기습메인C) -> 12턴(평온)
  deck[10] = DISASTER_POOL.earthquake.surprise;

  return deck;
};