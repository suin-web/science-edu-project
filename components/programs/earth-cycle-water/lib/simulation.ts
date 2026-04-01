// Pure simulation logic — no DOM references

export const STATE = { VAPOR: 'vapor', LIQUID: 'liquid', ICE: 'ice' } as const
export const ZONE  = { ATMO: 'atmo',  HYDRO: 'hydro',   GEO: 'geo'  } as const

export type ParticleState = typeof STATE[keyof typeof STATE]
export type ParticleZone  = typeof ZONE[keyof typeof ZONE]

export interface Zones {
  atmo:  { y: number; h: number }
  hydro: { y: number; h: number }
  geo:   { y: number; h: number }
}

export interface Particle {
  x: number; y: number
  state: ParticleState
  zone:  ParticleZone
  vx: number; vy: number
  r: number; alpha: number
  trail: { x: number; y: number }[]
  age: number
  inCloud: boolean; cloudTimer: number
}

export interface Controls {
  temp:  number
  humid: number
  veg:   number
  human: number
}

export interface FluxCounters { evap: number; prec: number; runoff: number; infil: number }

const CFG = { GRAVITY: 0.08, WIND_X: -0.015 }

export function computeZones(W: number, H: number): Zones {
  // 요청: 위층↓(경계 낮추기=기권 줄이기), 중간층 유지, 아래층 ×1.5
  // 기권 30%, 수권(중간) 55%, 지권(지하) 15%
  return {
    atmo:  { y: 0,        h: H * 0.45 },
    hydro: { y: H * 0.45, h: H * 0.40 },
    geo:   { y: H * 0.85, h: H * 0.15 },
  }
}

// shoreX ratio — must match renderer.ts SHORE_X_RATIO
const SHORE_X_RATIO = 0.52

export function makeParticle(
  W: number,
  zones: Zones,
  zone?: ParticleZone,
  surfaceY?: Float32Array,   // terrain surface for geo/hydro boundary check
): Particle {
  
  // 1. 전체 입자 분포 비율 조정 및 토양(산) 여부 판별
  let z: ParticleZone = zone as ParticleZone;
  let isSoil = false;
  
  if (!z) {
    const r = Math.random()
    if (r < 0.45) z = ZONE.HYDRO      // 45% 바다
    else if (r < 0.70) z = ZONE.ATMO  // 25% 하늘
    else {
      z = ZONE.GEO
      if (r < 0.85) isSoil = true     // 15% 산/토양 (지권 상단)
      // 나머지 15%는 깊은 지하 (지권 하단)
    }
  }

  let x: number, y: number, state: ParticleState, vx: number, vy: number

  if (z === ZONE.ATMO) {
    x = Math.random() * W
    y = zones.atmo.y + Math.random() * zones.atmo.h
    state = STATE.VAPOR
    vx = (Math.random() - .5) * .35; vy = (Math.random() - .5) * .18

  } else if (z === ZONE.HYDRO) {
    // 수권 입자: 대각선 해안선 오른쪽 영역에만 생성
    const shoreTopX    = W * SHORE_X_RATIO
    const shoreBottomX = W * (SHORE_X_RATIO + 0.14)
    const seaLevel     = zones.hydro.y
    const geoTop       = zones.geo.y
    const hydroH       = zones.hydro.h
    
    y = seaLevel + 8 + Math.random() * (hydroH - 16)
    const slopeFrac    = (y - seaLevel) / (geoTop - seaLevel)
    const leftBoundX   = shoreTopX + (shoreBottomX - shoreTopX) * slopeFrac
    x = leftBoundX + Math.random() * (W - leftBoundX)
    state = STATE.LIQUID
    vx = (Math.random() - .5) * .3; vy = (Math.random() - .5) * .2

  } else {
    // 2. 지권 입자를 '토양 수분(산)'과 '지하수'로 나누어 배치
    state = STATE.LIQUID
    if (isSoil) {
      // 산/토양 영역 (왼쪽 대각선 해안선 안쪽, 해수면~지하 사이)
      const shoreX = W * SHORE_X_RATIO
      x = Math.random() * shoreX
      // 산 표면 아래부터 지하 경계 위까지 무작위 배치
      y = zones.hydro.y + Math.random() * (zones.geo.y - zones.hydro.y)
      vx = 0.1 + Math.random() * 0.1 // 바다 쪽(오른쪽)으로 천천히 흐르도록 설정 (지표 유출 유도)
      vy = 0.1 + Math.random() * 0.1 // 아래(지하)로 천천히 스며들도록 설정 (침투 유도)
    } else {
      // 기존 깊은 지하층
      x = Math.random() * W
      y = zones.geo.y + 8 + Math.random() * (zones.geo.h - 16)
      vx = (Math.random() - .5) * .1; vy = Math.random() * .1
    }
  }

  return {
    x, y, state, zone: z, vx, vy,
    r: state === STATE.VAPOR ? 2.5 : (state as ParticleState) === STATE.ICE ? 3 : 2,
    alpha: state === STATE.VAPOR ? 0.80 : 0.92,
    trail: [], age: Math.random() * 200,
    inCloud: false, cloudTimer: 0,
  }
}

export function getEvapRate(c: Controls, speed: number) {
  return Math.max(0, Math.min(1, (c.temp + 20) / 70 + c.veg * .003 - c.human * .001)) * .0018 * speed
}
export function getPrecipRate(c: Controls, speed: number) {
  // 습도 40% 미만이면 강수 없음, 40~100% 구간에서 선형 증가
  // 기온이 낮을수록 응결 쉬워져 보너스 (냉각 강수)
  const humidFactor = Math.max(0, (c.humid - 40) / 60)        // 0 @ 40%, 1 @ 100%
  const coldBonus   = c.temp < 10 ? (10 - c.temp) / 30 : 0   // 최대 +0.33
  return Math.max(0, humidFactor + coldBonus) * .006 * speed  // 기존 0.0022 → 0.006
}
export function getInfilRate(c: Controls, speed: number) {
  return Math.max(.001, .3 + c.veg * .006 - c.human * .007) * .001 * speed
}
export function getRunoffRate(c: Controls, speed: number) {
  return (.2 + c.human * .004) * .001 * speed
}

export function updateParticle(
  p: Particle,
  dt: number,
  W: number,
  zones: Zones,
  controls: Controls,
  simSpeed: number,
  counters: FluxCounters,
  surfaceY?: Float32Array,   // for boundary checks
) {
  p.age += dt
  const isIce = controls.temp < 0
  const shoreX = W * SHORE_X_RATIO

  if (p.zone === ZONE.ATMO) {
    if (p.state === STATE.VAPOR) {
      // ── 1. 수증기 상태 (온도에 따른 해륙풍/계절풍 동적 적용) ──
      
      // [핵심] 기준 온도(15도)를 기점으로 바람의 방향과 세기가 바뀝니다.
      // 따뜻할 때 (>15도): 육지가 빨리 뜨거워져 바다에서 산으로 부는 해풍 (-x 방향)
      // 추울 때 (<15도): 육지가 빨리 식어 산에서 바다로 부는 육풍 (+x 방향)
      const windStrength = (15 - controls.temp) * 0.0015;
      const dynamicWindX = Math.max(-0.025, Math.min(0.025, windStrength));

      p.vx += (dynamicWindX + (Math.random() - .5) * .005) * dt;
      
      // 지형성 상승 기류: 산에 있으면서, 바람이 '산 쪽으로(-x)' 불 때만 밀려 올라감!
      if (p.x < shoreX && dynamicWindX < 0) {
        const lift = 1.0 - (p.x / shoreX);
        p.vy -= lift * 0.018 * dt; 
      } else {
        p.vy += (Math.random() - .5) * .007 * dt;
        if (controls.temp > 15) p.vy -= .006 * dt; // 바다 위 대류 현상
      }
      
      p.vx = Math.max(-.8, Math.min(.8, p.vx * .988));
      p.vy = Math.max(-.45, Math.min(.45, p.vy * .982));
      p.x += p.vx * dt; p.y += p.vy * dt;
      
      // 화면 밖으로 나가면 반대편에서 나타남 (지구의 둥근 순환 표현)
      if (p.x < 0) p.x += W; if (p.x > W) p.x -= W;

      const cloudCeiling = zones.atmo.y + zones.atmo.h * 0.35;
      if (p.y < cloudCeiling) { p.y = cloudCeiling; p.vy = Math.abs(p.vy) * .5; }

      let localPrecipRate = getPrecipRate(controls, simSpeed);
      
      // 지형성 강수 보너스: 바람이 산맥에 부딪힐 때만(해풍) 산 정상에 비를 뿌림
      if (p.x < shoreX && dynamicWindX < 0) {
        const mountainFactor = 1.0 - (p.x / shoreX);
        localPrecipRate += mountainFactor * 0.02 * simSpeed; 
      }

      const cloudBase = zones.hydro.y - (controls.humid / 100) * zones.atmo.h * 0.7;

      if (p.y < cloudBase && Math.random() < localPrecipRate) {
        p.state = isIce ? STATE.ICE : STATE.LIQUID;
        p.r = p.state === STATE.ICE ? 3 : 2;
        p.alpha = 0.88;
        p.vy = 0.5 + Math.random() * 0.5; // 비나 눈이 되어 떨어짐
        counters.prec++;
      } else {
        p.cloudTimer += dt;
        if (p.cloudTimer > 80 + Math.random() * 60) { p.inCloud = !p.inCloud; p.cloudTimer = 0; }
      }
    } else {
      // ── 2. 비/눈 상태 (물방울이 되어 바닥으로 떨어지는 애니메이션 로직) ──
      p.vy += CFG.GRAVITY * 0.6 * dt // 중력 가속도를 받아 점점 빠르게 떨어짐
      p.x += p.vx * dt; p.y += p.vy * dt
      if (p.x < 0) p.x += W; if (p.x > W) p.x -= W

      const isOcean = p.x >= shoreX
      // 입자가 닿아야 할 지표면 대략적 추정 (바다는 해수면 높이, 산은 대각선 경사)
      const terrainY = isOcean ? zones.hydro.y : zones.hydro.y - ((shoreX - p.x) / shoreX) * (zones.atmo.h * 0.4)

      // 지표면에 도달했을 때 비로소 지권/수권으로 편입
      if (p.y >= terrainY) {
        if (isOcean) {
          p.zone = ZONE.HYDRO
          p.vy = 0.5 // 바다에 퐁당
        } else {
          p.zone = ZONE.GEO
          p.y = terrainY // 산 표면에 안착
          p.vx = 0.2 + Math.random() * 0.15 // 바다 쪽으로 흘러내림 (지표 유출)
          p.vy = 0.1 + Math.random() * 0.1  // 스며듦 (침투)
          counters.infil++; // 💡 핵심 추가: 빗물이 땅에 스며드는 것을 '침투 흐름'으로 카운트합니다!
        }
      }
    }

  // ... (기존 기권 ZONE.ATMO 처리 코드) ...

    } else if (p.zone === ZONE.HYDRO) {
      // ── 2. ZONE.HYDRO — 수권 (바다) ──
      
      if (p.state === STATE.ICE) {
        // 🧊 눈/얼음 부력 로직: 바다에 빠지면 가라앉지 않고 수면으로 떠오름
        const surfaceY = zones.hydro.y;
        if (p.y > surfaceY + 4) {
          p.vy -= 0.03 * dt; // 수면 아래에 있으면 위로 밀어올리는 부력 작용
        } else {
          p.y = surfaceY + Math.random() * 3; // 수면 위에서 찰랑거림
          p.vy *= 0.5; 
        }
        p.vx += (Math.random() - 0.5) * 0.005 * dt; // 해류를 따라 천천히 표류
        
        // 온도가 영상(0도 이상)으로 올라가면 서서히 녹아서 다시 물(액체)이 됨
        if (controls.temp > 0 && Math.random() < controls.temp * 0.005 * simSpeed) {
          p.state = STATE.LIQUID;
          p.r = 2; // 크기를 다시 물방울 크기로
        }
      } else {
        // 💧 일반 바닷물(액체) 로직
        p.vx += (Math.random() - 0.5) * 0.01 * dt;
        p.vy += (Math.random() - 0.5) * 0.01 * dt;
        
        // 💡 수정 1. 대류 현상: 온도가 25도 이상으로 뜨거워지면 깊은 바닷물도 표면으로 상승합니다
        if (controls.temp > 25) {
          p.vy -= 0.008 * dt; 
        }

        // 결빙: 영하의 날씨가 지속되면 바닷물 표면부터 얼어붙기 시작함
        if (controls.temp <= -5 && p.y < zones.hydro.y + 15 && Math.random() < 0.002 * simSpeed) {
          p.state = STATE.ICE;
          p.r = 3;
        }
      }

      // 위치 업데이트 및 경계면 충돌 처리
      p.x += p.vx * dt; p.y += p.vy * dt;
      
      // 바다 오른쪽 끝으로 나가면 다시 해안가 쪽으로 자연스럽게 순환
      if (p.x > W) p.x -= (W - shoreX); 
      if (p.x < shoreX) { p.x = shoreX; p.vx *= -0.5; }
      
      const hydroBot = zones.hydro.y + zones.hydro.h;
      if (p.y > hydroBot - 4) { p.y = hydroBot - 4; p.vy *= -0.5; }
      if (p.state === STATE.LIQUID && p.y < zones.hydro.y) { p.y = zones.hydro.y; p.vy *= -0.5; }

      // ☀️ 증발 (액체 상태일 때만 활발하게 일어남, 얼음은 승화량이 적어 제외)
      if (p.state === STATE.LIQUID) {
        
        // 💡 핵심 수정: 온도가 영하(-20도)로 떨어져도 수치가 0이 되지 않도록 최소값(8)을 보장합니다!
        const evapTemp = Math.max(8, controls.temp + 10); 
        
        const evapRate = (evapTemp / 50) * 0.006 * simSpeed;
        if (Math.random() < evapRate && p.y < zones.hydro.y + 60) { 
          p.zone = ZONE.ATMO; p.state = STATE.VAPOR;
          p.vy = -(0.5 + Math.random() * 0.5); // 하늘로 솟구침
          p.r = 2.5; p.alpha = 0.7;
          counters.evap++;
        }
      }
    } else {
      // ── 3. ZONE.GEO — 지권 (기존 코드 이어짐) ──
    const isSoil = p.y < zones.geo.y; // 지권 상단선보다 위면 산/토양 (얕은 흙)
    
    if (isSoil) {
      // 🌿 [1] 현실적인 지표/하천 유출 (Baseflow & Surface Runoff)
      const baseFlow = 0.035; // 기본 하천 유속 (항상 바다로 향하는 힘 보장)
      const vegSlowdown = (controls.veg / 100) * 0.025; // 숲이 물을 머금어 속도를 늦춤 (하지만 0이 되진 않음)
      const humanAccel = (controls.human / 100) * 0.25; // 콘크리트 포장으로 인한 엄청난 가속 (홍수 유발)
      
      p.vx += (baseFlow - vegSlowdown + humanAccel) * dt; // 바다(오른쪽)를 향해 흐름
      p.vy += 0.015 * dt; // 중력 침투

      // 🌿 [2] 증산 작용 (Transpiration) 밸런스 패치
      // 물이 바다로 가기 전에 전부 마르지 않도록 확률을 현실적으로 조정
      if (controls.veg > 0 && Math.random() < (controls.veg / 100) * 0.0012 * simSpeed) {
        p.zone = ZONE.ATMO; 
        p.state = STATE.VAPOR;
        p.vy = -(0.5 + Math.random() * 0.4); 
        p.r = 2.5; p.alpha = 0.7;
        counters.evap++; 
        return;
      }
    } else {
      // [3] 깊은 지하수 순환
      p.vx += 0.01 * dt; // 지하수도 멈추지 않고 바다를 향해 꾸준히 이동
      p.vy += (Math.random() - 0.5) * 0.01 * dt; 
    }

    // 🚨 [4] 불투수면 마찰력 감소 효과 (핵심)
    // 인간 활동(아스팔트/콘크리트)이 많아지면 지표면 마찰이 사라져 물이 쏜살같이 미끄러짐
    const frictionX = isSoil ? Math.min(0.99, 0.90 + (controls.human / 100) * 0.09) : 0.88;
    p.vx *= frictionX; 
    p.vy *= isSoil ? 0.94 : 0.88; 
    
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.x < 0) p.x += W; 

    const geoBot = zones.geo.y + zones.geo.h;
    if (p.y > geoBot - 4) { p.y = geoBot - 4; p.vy *= -0.3; }
    if (p.y < zones.hydro.y - 4) { p.y = zones.hydro.y - 4; p.vy = Math.abs(p.vy) * 0.2; }

    // ── 바다(수권)와 만나는 순간 ──
    if (p.x >= shoreX) {
      p.zone = ZONE.HYDRO; 
      p.state = STATE.LIQUID;
      
      if (isSoil) {
        // 🌊 하천 유출: 홍수 시각화
        p.y = zones.hydro.y + 2 + Math.random() * 6;
        
        // 인간 활동이 높으면 바다로 진입할 때 튕겨 나가는 관성(가속도)을 강하게 부여
        const floodKick = (controls.human / 100) * 2.0; 
        p.vx = 0.4 + floodKick; // 바다 쪽으로 강력하게 팍 치고 나감
        p.vy = 0.3; 
        counters.runoff++;
      } else {
        // 해저 지하수 유출
        p.y = zones.geo.y - 5 - Math.random() * 20; 
        p.vx = 0.2; // 지하수는 조용히 스며나옴
        p.vy = -0.1; 
      }
      p.r = 2; p.alpha = 0.88;
      return;
    }

    // 고여있는 입자 보조 방출
    if (Math.random() < getRunoffRate(controls, simSpeed) * 0.15) { 
      p.zone = ZONE.HYDRO; p.state = STATE.LIQUID;
      p.x = shoreX + Math.random() * (W - shoreX) * 0.2;
      p.y = zones.hydro.y + zones.hydro.h * 0.5;
      p.vy = -0.1; p.r = 2; p.alpha = 0.88;
      counters.runoff++; 
      return;
    }
  }
}