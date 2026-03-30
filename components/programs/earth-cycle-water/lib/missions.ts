export type Difficulty = 'easy' | 'normal' | 'hard'

export interface SimState {
  temp: number
  humid: number
  veg: number
  human: number
  atmoPct: number
  hydroPct: number
  geoPct: number
  iceCount: number
  evapRate: number
  precRate: number
  runoffRate: number
  infiltRate: number
}

export interface MissionCondition {
  id: string
  label: string
  check: (s: SimState) => boolean
  sustain?: number   // seconds condition must be held
  _met?: boolean     // runtime flag
}

export interface Mission {
  id: string
  icon: string
  title: string
  difficulty: Difficulty
  description: string
  hint: string
  timeLimit: number  // seconds
  science: string    // HTML string
  conditions: MissionCondition[]
  starCriteria: {
    three: (elapsed: number) => boolean
    two:   (elapsed: number) => boolean
  }
  reward: number
}

export const MISSIONS: Mission[] = [
  {
    id: 'M01',
    icon: '☀️',
    title: '증발을 일으켜라!',
    difficulty: 'easy',
    description: '온도를 높여 수권에서 기권으로 증발이 활발하게 일어나도록 만들어보세요.',
    hint: '💡 온도 슬라이더를 오른쪽으로 올려보세요. 물 분자가 에너지를 얻으면 기체가 돼요!',
    timeLimit: 90,
    science: '<b>증발(evaporation)</b>은 액체 표면의 물 분자가 충분한 운동 에너지를 얻어 기체 상태로 바뀌는 현상이에요. 온도가 높을수록 에너지가 큰 분자가 많아져 증발이 빨라집니다. 수권에서 기권으로 물이 이동하는 핵심 경로예요.',
    conditions: [
      { id: 'temp_high', label: '온도 30°C 이상 설정',          check: (s) => s.temp >= 30 },
      { id: 'atmo_inc',  label: '기권 물 분포 20% 이상',         check: (s) => s.atmoPct >= 20 },
      { id: 'evap_rate', label: '증발 흐름 3 이상 유지 (3초)',   check: (s) => s.evapRate >= 3, sustain: 3 },
    ],
    starCriteria: { three: (t) => t < 30, two: (t) => t < 60 },
    reward: 150,
  },
  {
    id: 'M02',
    icon: '🌧️',
    title: '구름에서 비를 내려라!',
    difficulty: 'easy',
    description: '기권에 충분한 수증기를 모은 뒤 강수가 일어나도록 조건을 만들어보세요.',
    hint: '💡 먼저 온도를 높여 증발시킨 뒤, 습도를 높여서 구름이 포화 상태가 되면 비가 내려요!',
    timeLimit: 120,
    science: '<b>강수(precipitation)</b>는 대기 중의 수증기가 냉각되거나 포화 상태가 되어 물방울이나 얼음 결정으로 변해 떨어지는 현상이에요. 습도가 높을수록 강수가 활발해지고, 온도가 낮으면 눈으로 내리기도 해요.',
    conditions: [
      { id: 'atmo_loaded', label: '기권 물 분포 25% 이상',         check: (s) => s.atmoPct >= 25 },
      { id: 'humid_up',    label: '습도 70% 이상 설정',            check: (s) => s.humid >= 70 },
      { id: 'prec_rate',   label: '강수 흐름 4 이상 유지 (3초)',   check: (s) => s.precRate >= 4, sustain: 3 },
    ],
    starCriteria: { three: (t) => t < 50, two: (t) => t < 90 },
    reward: 150,
  },
  {
    id: 'M03',
    icon: '❄️',
    title: '빙하 시대를 만들어라!',
    difficulty: 'normal',
    description: '온도를 낮춰 수권의 물이 얼음으로 변하고 기권에 눈이 내리는 환경을 만들어보세요.',
    hint: '💡 온도를 0°C 이하로 내리면 물이 얼어요. 수권의 얼음 입자가 30개 이상 되도록 해보세요!',
    timeLimit: 150,
    science: '<b>결빙(freezing)</b>은 온도가 0°C 이하로 떨어질 때 물 분자가 에너지를 잃고 규칙적인 격자 구조(얼음)로 굳는 현상이에요. 지구 역사에서 빙하기에는 기온 하락으로 극지방의 빙하가 확장되어 수권의 물 분포가 크게 바뀌었어요.',
    conditions: [
      { id: 'below_zero', label: '온도 -5°C 이하 설정',              check: (s) => s.temp <= -5 },
      { id: 'ice_exists', label: '얼음 입자 30개 이상',              check: (s) => s.iceCount >= 30 },
      { id: 'snow_falls', label: '눈(강수) 흐름 2 이상 유지 (5초)', check: (s) => s.precRate >= 2 && s.temp < 0, sustain: 5 },
    ],
    starCriteria: { three: (t) => t < 60, two: (t) => t < 110 },
    reward: 200,
  },
  {
    id: 'M04',
    icon: '🌿',
    title: '식물의 힘 — 증산 작용',
    difficulty: 'normal',
    description: '식생을 늘려 식물의 증산 작용이 물 순환에 미치는 영향을 확인해보세요.',
    hint: '💡 식생을 최대로 높이고, 온도도 적당히 올려보세요. 식물이 뿌리로 흡수한 물을 잎에서 내보내요!',
    timeLimit: 150,
    science: '<b>증산 작용(transpiration)</b>은 식물이 뿌리에서 흡수한 물을 잎의 기공을 통해 수증기로 방출하는 현상이에요. 삼림이 무성한 지역은 증산 작용으로 대기 중 수분이 풍부해져 강수량이 증가하는 경향이 있어요.',
    conditions: [
      { id: 'veg_max',    label: '식생 80% 이상 설정',               check: (s) => s.veg >= 80 },
      { id: 'temp_warm',  label: '온도 15°C 이상',                   check: (s) => s.temp >= 15 },
      { id: 'atmo_high',  label: '기권 물 분포 30% 이상 달성',       check: (s) => s.atmoPct >= 30 },
      { id: 'evap_boost', label: '증발 흐름 5 이상 유지 (5초)',      check: (s) => s.evapRate >= 5, sustain: 5 },
    ],
    starCriteria: { three: (t) => t < 70, two: (t) => t < 120 },
    reward: 250,
  },
  {
    id: 'M05',
    icon: '🏙️',
    title: '도시화와 홍수 위험',
    difficulty: 'hard',
    description: '도시화를 높여 불투수면이 증가할 때 지표 유출이 폭발적으로 늘어나는 현상을 재현하세요.',
    hint: '💡 인간 활동을 최대로 올려보세요. 콘크리트는 물을 흡수 못해서 강으로 바로 흘러들어요!',
    timeLimit: 120,
    science: '<b>불투수면(impervious surface)</b>이 증가하면 빗물이 토양으로 스며들지 못하고 지표를 따라 흘러 하천으로 유입돼요. 이는 홍수 위험을 높이고 지하수 보충을 방해해요. 서울을 포함한 대도시의 도시 홍수 문제가 이로 인해 심화되고 있어요.',
    conditions: [
      { id: 'human_max',   label: '인간 활동 80% 이상 설정',           check: (s) => s.human >= 80 },
      { id: 'infil_drop',  label: '지권 물 분포 8% 이하로 감소',       check: (s) => s.geoPct <= 8 },
      { id: 'runoff_high', label: '지표유출 흐름 6 이상 유지 (5초)',   check: (s) => s.runoffRate >= 6, sustain: 5 },
    ],
    starCriteria: { three: (t) => t < 50, two: (t) => t < 90 },
    reward: 300,
  },
  {
    id: 'M06',
    icon: '🌊',
    title: '균형 잡힌 물 순환',
    difficulty: 'hard',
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
    starCriteria: { three: (t) => t < 80, two: (t) => t < 140 },
    reward: 400,
  },
]
