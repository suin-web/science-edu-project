export type Difficulty = 'easy' | 'normal' | 'hard'

export interface SimState {
  temp: number; humid: number; veg: number; human: number
  atmoPct: number; hydroPct: number; geoPct: number
  iceCount: number
  evapRate: number; precRate: number; runoffRate: number; infiltRate: number
}

export interface MissionCondition {
  id: string; label: string
  check: (s: SimState) => boolean
  sustain?: number
  _met?: boolean
}

// 미션 중간에 뜨는 선택형 질문
export interface MissionQuiz {
  id: string
  triggerConditionId: string   // 이 conditionId가 처음 달성될 때 발동
  question: string
  options: string[]
  correctIndex: number
  explanation: string          // 정답 해설 (정오 무관하게 표시)
}

// 미션 완료 후 표시되는 인과 요약
export interface MissionSummary {
  chain: string[]              // 인과 체인 단계들 (화살표로 연결)
  insight: string              // 한 줄 핵심 정리
}

export interface Mission {
  id: string; icon: string; title: string; difficulty: Difficulty
  description: string; hint: string; timeLimit: number
  science: string
  conditions: MissionCondition[]
  starCriteria: { three: (t: number) => boolean; two: (t: number) => boolean }
  reward: number
  quiz?: MissionQuiz           // 선택적 — 있으면 조건 달성 시 퀴즈 발동
  summary: MissionSummary      // 완료 시 인과 요약
}

export const MISSIONS: Mission[] = [
  {
    id: 'M01', icon: '☀️', title: '증발을 일으켜라!', difficulty: 'easy',
    description: '온도를 높여 수권에서 기권으로 증발이 활발하게 일어나도록 만들어보세요.',
    hint: '💡 온도 슬라이더를 오른쪽으로 올려보세요. 물 분자가 에너지를 얻으면 기체가 돼요!',
    timeLimit: 90,
    science: '<b>증발(evaporation)</b>은 액체 표면의 물 분자가 충분한 운동 에너지를 얻어 기체 상태로 바뀌는 현상이에요. 온도가 높을수록 에너지가 큰 분자가 많아져 증발이 빨라집니다.',
    conditions: [
      { id: 'temp_high', label: '온도 30°C 이상 설정',        check: (s) => s.temp >= 30 },
      { id: 'atmo_inc',  label: '기권 물 분포 20% 이상',       check: (s) => s.atmoPct >= 20 },
      { id: 'evap_rate', label: '증발 흐름 3 이상 유지 (3초)', check: (s) => s.evapRate >= 3, sustain: 3 },
    ],
    quiz: {
      id: 'q_m01',
      triggerConditionId: 'atmo_inc',
      question: '기권의 수분이 늘어난 이유는 무엇일까요?',
      options: [
        '온도가 높아져 물 분자의 운동 에너지가 커졌기 때문',
        '바람이 강해져 물을 위로 올려보냈기 때문',
        '습도 슬라이더를 조정했기 때문',
      ],
      correctIndex: 0,
      explanation: '온도가 높아지면 물 분자가 더 빠르게 운동하여 액체 표면을 탈출해 기체(수증기)가 돼요. 이것이 바로 증발이에요!'
    },
    summary: {
      chain: ['온도 상승', '물 분자 에너지 증가', '증발 활성화', '기권 수분 증가'],
      insight: '온도가 높을수록 수권의 물이 기권으로 더 많이 이동해요'
    },
    starCriteria: { three: (t) => t < 30, two: (t) => t < 60 },
    reward: 150,
  },
  {
    id: 'M02', icon: '🌧️', title: '구름에서 비를 내려라!', difficulty: 'easy',
    description: '기권에 충분한 수증기를 모은 뒤 강수가 일어나도록 조건을 만들어보세요.',
    hint: '💡 먼저 온도를 높여 증발시킨 뒤, 습도를 높여서 구름이 포화 상태가 되면 비가 내려요!',
    timeLimit: 120,
    science: '<b>강수(precipitation)</b>는 대기 중의 수증기가 냉각되거나 포화 상태가 되어 물방울이나 얼음 결정으로 변해 떨어지는 현상이에요.',
    conditions: [
      { id: 'atmo_loaded', label: '기권 물 분포 25% 이상',       check: (s) => s.atmoPct >= 25 },
      { id: 'humid_up',    label: '습도 70% 이상 설정',          check: (s) => s.humid >= 70 },
      { id: 'prec_rate',   label: '강수 흐름 4 이상 유지 (3초)', check: (s) => s.precRate >= 4, sustain: 3 },
    ],
    quiz: {
      id: 'q_m02',
      triggerConditionId: 'humid_up',
      question: '습도가 높아지면 왜 비가 내리기 쉬워질까요?',
      options: [
        '대기 중 수증기가 충분해져 물방울로 응결되기 쉬워지기 때문',
        '습도가 높으면 구름이 더 빠르게 움직이기 때문',
        '습도와 강수는 서로 관계가 없기 때문',
      ],
      correctIndex: 0,
      explanation: '대기가 수증기를 품을 수 있는 한계(포화 수증기량)를 넘으면 초과분이 물방울로 응결돼요. 습도가 높을수록 이 한계에 더 빨리 도달하는 거예요!'
    },
    summary: {
      chain: ['기권 수분 축적', '습도 포화', '수증기 응결', '강수 발생', '수권으로 복귀'],
      insight: '수증기가 기권에 충분히 쌓이면 응결되어 다시 수권으로 돌아와요'
    },
    starCriteria: { three: (t) => t < 50, two: (t) => t < 90 },
    reward: 150,
  },
  {
    id: 'M03', icon: '❄️', title: '빙하 시대를 만들어라!', difficulty: 'normal',
    description: '온도를 낮춰 수권의 물이 얼음으로 변하고 기권에 눈이 내리는 환경을 만들어보세요.',
    hint: '💡 온도를 0°C 이하로 내리면 물이 얼어요. 수권의 얼음 입자가 30개 이상 되도록 해보세요!',
    timeLimit: 150,
    science: '<b>결빙(freezing)</b>은 온도가 0°C 이하로 떨어질 때 물 분자가 에너지를 잃고 규칙적인 격자 구조(얼음)로 굳는 현상이에요.',
    conditions: [
      { id: 'below_zero', label: '온도 -5°C 이하 설정',             check: (s) => s.temp <= -5 },
      { id: 'ice_exists', label: '얼음 입자 30개 이상',             check: (s) => s.iceCount >= 30 },
      { id: 'snow_falls', label: '눈(강수) 흐름 2 이상 유지 (5초)', check: (s) => s.precRate >= 2 && s.temp < 0, sustain: 5 },
    ],
    quiz: {
      id: 'q_m03',
      triggerConditionId: 'ice_exists',
      question: '같은 물인데 얼음이 되면 물 순환에서 어떤 변화가 생길까요?',
      options: [
        '얼음은 증발이 거의 안 되어 기권과의 물 교환이 줄어들어요',
        '얼음은 더 빨리 증발해서 기권에 수증기가 많아져요',
        '얼음과 물은 순환에서 똑같이 작동해요',
      ],
      correctIndex: 0,
      explanation: '얼음 상태에서는 분자 운동이 매우 느려 증발(승화)이 거의 일어나지 않아요. 빙하기에 많은 물이 얼음으로 묶이면 해수면이 낮아지는 것도 이 때문이에요!'
    },
    summary: {
      chain: ['기온 하강', '물 분자 에너지 감소', '결빙 진행', '순환 속도 둔화'],
      insight: '온도가 낮아지면 물이 얼음으로 묶여 순환이 느려져요'
    },
    starCriteria: { three: (t) => t < 60, two: (t) => t < 110 },
    reward: 200,
  },
  {
    id: 'M04', icon: '🌿', title: '식물의 힘 — 증산 작용', difficulty: 'normal',
    description: '식생을 늘려 식물의 증산 작용이 물 순환에 미치는 영향을 확인해보세요.',
    hint: '💡 식생을 최대로 높이고, 온도도 적당히 올려보세요. 식물이 뿌리로 흡수한 물을 잎에서 내보내요!',
    timeLimit: 150,
    science: '<b>증산 작용(transpiration)</b>은 식물이 뿌리에서 흡수한 물을 잎의 기공을 통해 수증기로 방출하는 현상이에요.',
    conditions: [
      { id: 'veg_max',    label: '식생 80% 이상 설정',             check: (s) => s.veg >= 80 },
      { id: 'temp_warm',  label: '온도 15°C 이상',                 check: (s) => s.temp >= 15 },
      { id: 'atmo_high',  label: '기권 물 분포 30% 이상 달성',     check: (s) => s.atmoPct >= 30 },
      { id: 'evap_boost', label: '증발 흐름 5 이상 유지 (5초)',    check: (s) => s.evapRate >= 5, sustain: 5 },
    ],
    quiz: {
      id: 'q_m04',
      triggerConditionId: 'atmo_high',
      question: '식생이 많아졌을 때 기권 수분이 늘어난 두 가지 경로는?',
      options: [
        '토양 침투 증가 + 식물 증산 작용',
        '강수 증가 + 해양 증발 증가',
        '기온 상승 + 바람 감소',
      ],
      correctIndex: 0,
      explanation: '식물은 ① 뿌리로 지하수를 빨아들여 잎에서 증산시키고, ② 뿌리가 토양을 느슨하게 해 침투율을 높여요. 두 경로 모두 물이 지권→기권으로 이동하는 걸 도와줘요!'
    },
    summary: {
      chain: ['식생 증가', '증산 작용 활발', '지권→기권 이동 증가', '강수량 증가'],
      insight: '숲은 물을 땅에서 하늘로 퍼 올리는 자연의 펌프예요'
    },
    starCriteria: { three: (t) => t < 70, two: (t) => t < 120 },
    reward: 250,
  },
  {
    id: 'M05', icon: '🏙️', title: '도시화와 홍수 위험', difficulty: 'hard',
    description: '도시화를 높여 불투수면이 증가할 때 지표 유출이 폭발적으로 늘어나는 현상을 재현하세요.',
    hint: '💡 인간 활동을 최대로 올려보세요. 콘크리트는 물을 흡수 못해서 강으로 바로 흘러들어요!',
    timeLimit: 120,
    science: '<b>불투수면(impervious surface)</b>이 증가하면 빗물이 토양으로 스며들지 못하고 지표를 따라 흘러 하천으로 유입돼요. 이는 홍수 위험을 높이고 지하수 보충을 방해해요.',
    conditions: [
      { id: 'human_max',   label: '인간 활동 80% 이상 설정',         check: (s) => s.human >= 80 },
      { id: 'infil_drop',  label: '지권 물 분포 8% 이하로 감소',     check: (s) => s.geoPct <= 8 },
      { id: 'runoff_high', label: '지표유출 흐름 6 이상 유지 (5초)', check: (s) => s.runoffRate >= 6, sustain: 5 },
    ],
    quiz: {
      id: 'q_m05',
      triggerConditionId: 'infil_drop',
      question: '도시화로 지권 수분이 줄어들면 어떤 문제가 생길까요?',
      options: [
        '지하수가 고갈되어 가뭄에 취약해지고, 동시에 지표 유출로 홍수 위험도 커져요',
        '지권 수분이 줄면 증발도 줄어 오히려 가뭄만 생겨요',
        '도시화는 물 순환에 큰 영향을 주지 않아요',
      ],
      correctIndex: 0,
      explanation: '도시화의 역설이에요. 비가 오면 땅에 스며들지 못해 홍수가 나지만, 평상시엔 지하수 보충이 안 돼 가뭄이 생겨요. 가뭄과 홍수가 동시에 심해지는 거예요!'
    },
    summary: {
      chain: ['도시화(불투수면 증가)', '침투 차단', '지하수 감소 + 유출 폭증', '홍수·가뭄 동시 심화'],
      insight: '콘크리트는 물이 땅속으로 스며드는 길을 막아 순환을 망가뜨려요'
    },
    starCriteria: { three: (t) => t < 50, two: (t) => t < 90 },
    reward: 300,
  },
  {
    id: 'M06', icon: '🌊', title: '균형 잡힌 물 순환', difficulty: 'hard',
    description: '증발·강수·침투·유출이 모두 활발하게 일어나는 이상적인 물 순환 상태를 만들어보세요.',
    hint: '💡 슬라이더를 조합해서 4가지 순환 흐름이 동시에 3 이상이 되도록 맞춰보세요. 정답은 하나가 아니에요!',
    timeLimit: 180,
    science: '건강한 지구 시스템은 <b>증발 → 강수 → 침투 → 유출</b>의 물 순환이 균형을 이뤄요. 어느 한 경로가 막히면 가뭄, 홍수, 지하수 고갈 등의 문제가 생겨요.',
    conditions: [
      { id: 'all_evap',   label: '증발 흐름 3 이상',     check: (s) => s.evapRate   >= 3 },
      { id: 'all_prec',   label: '강수 흐름 3 이상',     check: (s) => s.precRate   >= 3 },
      { id: 'all_infil',  label: '침투 흐름 2 이상',     check: (s) => s.infiltRate >= 2 },
      { id: 'all_runoff', label: '지표유출 흐름 2 이상', check: (s) => s.runoffRate >= 2 },
      {
        id: 'sustained', label: '4가지 모두 10초간 유지',
        check: (s) => s.evapRate >= 3 && s.precRate >= 3 && s.infiltRate >= 2 && s.runoffRate >= 2,
        sustain: 10,
      },
    ],
    quiz: {
      id: 'q_m06',
      triggerConditionId: 'sustained',
      question: '물 순환이 균형 잡혔다는 것은 어떤 의미일까요?',
      options: [
        '각 권역 사이의 물 이동이 지속적으로 일어나 어느 한 곳에 물이 쌓이지 않는 상태',
        '모든 슬라이더가 50%에 맞춰진 상태',
        '기권에 물이 가장 많이 모인 상태',
      ],
      correctIndex: 0,
      explanation: '균형이란 한 방향으로 흐르다 멈추는 게 아니라, 기권↔수권↔지권 사이를 물이 쉬지 않고 순환하는 동적 평형 상태예요. 지구의 물은 이 균형 덕분에 수십억 년째 순환하고 있어요!'
    },
    summary: {
      chain: ['증발', '강수', '침투', '유출', '다시 증발…'],
      insight: '지구의 물은 권역을 오가며 끊임없이 순환해요 — 이게 바로 지구시스템이에요'
    },
    starCriteria: { three: (t) => t < 80, two: (t) => t < 140 },
    reward: 400,
  },
]
