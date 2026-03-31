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

const CFG = { GRAVITY: 0.08, WIND_X: 0.015 }

export function computeZones(W: number, H: number): Zones {
  return {
    atmo:  { y: 0,        h: H * 0.38 },   // 기권 (하늘)
    hydro: { y: H * 0.38, h: H * 0.52 },   // 수권: 더 넓어짐 (해양 비중 증가)
    geo:   { y: H * 0.90, h: H * 0.10 },   // 지권: 더 얇아짐 (지하 단면만)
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
  const z: ParticleZone = zone ?? (Math.random() < 0.65 ? ZONE.HYDRO : Math.random() < 0.55 ? ZONE.ATMO : ZONE.GEO)
  let x: number, y: number, state: ParticleState, vx: number, vy: number

  if (z === ZONE.ATMO) {
    x = Math.random() * W
    y = zones.atmo.y + Math.random() * zones.atmo.h
    state = STATE.VAPOR
    vx = (Math.random() - .5) * .35; vy = (Math.random() - .5) * .18

  } else if (z === ZONE.HYDRO) {
    // 수권 입자: 대각선 해안선 오른쪽 영역에만 생성
    // shoreTopX(해수면) ~ shoreBottomX(지권 상단)를 잇는 대각선 경계 반영
    const shoreTopX    = W * SHORE_X_RATIO
    const shoreBottomX = W * (SHORE_X_RATIO + 0.14)
    const seaLevel     = zones.hydro.y
    const geoTop       = zones.geo.y
    const hydroH       = zones.hydro.h
    // 랜덤 y 먼저 결정
    y = seaLevel + 8 + Math.random() * (hydroH - 16)
    // 해당 y에서의 대각선 왼쪽 경계 x 계산
    const slopeFrac    = (y - seaLevel) / (geoTop - seaLevel)  // 0(해수면) → 1(지권)
    const leftBoundX   = shoreTopX + (shoreBottomX - shoreTopX) * slopeFrac
    x = leftBoundX + Math.random() * (W - leftBoundX)
    state = STATE.LIQUID
    vx = (Math.random() - .5) * .3; vy = (Math.random() - .5) * .2

  } else {
    // 지권 입자는 geo 존 안에서만 (지하층)
    x = Math.random() * W
    y = zones.geo.y + 8 + Math.random() * (zones.geo.h - 16)
    state = STATE.LIQUID
    vx = (Math.random() - .5) * .1; vy = Math.random() * .1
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
    p.vx += (CFG.WIND_X + (Math.random() - .5) * .005) * dt
    p.vy += (Math.random() - .5) * .007 * dt
    if (controls.temp > 15) p.vy -= .006 * dt
    p.vx = Math.max(-.8, Math.min(.8, p.vx * .988))
    p.vy = Math.max(-.45, Math.min(.45, p.vy * .982))
    p.x += p.vx * dt; p.y += p.vy * dt
    if (p.x < 0) p.x += W; if (p.x > W) p.x -= W
    if (p.y < 4) { p.y = 4; p.vy = Math.abs(p.vy) * .5 }

    // 강수 트리거: 습도에 따라 기권 하단부(해수면 위 일정 고도)부터 발동
    // 습도가 높을수록 더 높은 고도에서도 강수 가능 (구름 하단 효과)
    const precipZoneTop = zones.hydro.y - (controls.humid / 100) * zones.atmo.h * 0.45
    if (p.y > precipZoneTop && Math.random() < getPrecipRate(controls, simSpeed)) {
      // 산 위(왼쪽)에 내리는 비는 지표 유출로 처리 (수권 입자로 만들되, 해안 이동)
      if (p.x < shoreX) {
        // 산 위 강수 → 지표 토양 수분으로 (지권 입자, 현재 강수 위치 그대로)
        p.zone = ZONE.GEO; p.state = STATE.LIQUID
        // 산 표면에 가깝게 배치 (geo.y까지 내려보내지 않고 현재 y 근처 유지)
        p.y = Math.max(p.y, zones.hydro.y - 10)  // 해수면 약간 위
        p.vy = 0.15 + Math.random() * 0.1        // 천천히 아래로 (유출 흐름)
        p.vx = 0.2 + Math.random() * 0.15        // 오른쪽으로 흘러 해안 방향
        p.r = 2; p.alpha = .75
        counters.prec++
      } else {
        // 바다 위 강수 → 수권 입자
        p.zone = ZONE.HYDRO; p.state = isIce ? STATE.ICE : STATE.LIQUID
        p.vy = .5; p.r = p.state === STATE.ICE ? 3 : 2; p.alpha = .88
        counters.prec++
      }
      return
    }
    p.cloudTimer += dt
    if (p.cloudTimer > 80 + Math.random() * 60) { p.inCloud = !p.inCloud; p.cloudTimer = 0 }

  } else if (p.zone === ZONE.HYDRO) {
    p.vx += (Math.random() - .5) * .02 * dt; p.vy += CFG.GRAVITY * .3 * dt
    p.vx *= .97; p.vy *= .94
    p.x += p.vx * dt; p.y += p.vy * dt

    // 수권 입자: 대각선 해안 경계(shoreTop~shoreBottom 사선) 왼쪽으로 못 나가게
    const shoreTopXH    = W * SHORE_X_RATIO
    const shoreBottomXH = W * (SHORE_X_RATIO + 0.14)
    const seaLvl        = zones.hydro.y
    const geoTopH       = zones.geo.y
    const fracY         = Math.max(0, Math.min(1, (p.y - seaLvl) / (geoTopH - seaLvl)))
    const diagonalX     = shoreTopXH + (shoreBottomXH - shoreTopXH) * fracY
    if (p.x < diagonalX) { p.x = diagonalX + 2; p.vx = Math.abs(p.vx) * 0.5 }
    if (p.x > W) p.x = diagonalX + Math.random() * (W - diagonalX)

    const hydroBot = zones.hydro.y + zones.hydro.h
    if (p.y > hydroBot - 4) { p.y = hydroBot - 4; p.vy *= -.4 }
    if (p.y < zones.hydro.y + 4) { p.y = zones.hydro.y + 4; p.vy = Math.abs(p.vy) * .3 }

    if (isIce && p.state === STATE.LIQUID && Math.random() < .001 * simSpeed) {
      p.state = STATE.ICE; p.r = 3; p.vx *= .1; p.vy *= .1; return
    }
    if (!isIce && p.state === STATE.ICE && Math.random() < .002 * simSpeed) {
      p.state = STATE.LIQUID; p.r = 2
    }

    // 증발: 바다 표면에서 기권으로
    if (Math.random() < getEvapRate(controls, simSpeed)) {
      p.zone = ZONE.ATMO; p.state = STATE.VAPOR
      p.vy = -(0.4 + Math.random() * .4)
      p.y = zones.hydro.y - 6; p.r = 2.5; p.alpha = .5
      counters.evap++; return
    }

    // 침투: 지권으로
    if (Math.random() < getInfilRate(controls, simSpeed)) {
      p.zone = ZONE.GEO; p.state = STATE.LIQUID; p.vy = .3
      p.y = zones.geo.y + 10; p.r = 2; p.alpha = .7
      counters.infil++; return
    }

  } else {
    // ZONE.GEO — 지하층
    p.vx += (Math.random() - .5) * .008 * dt; p.vy += CFG.GRAVITY * .08 * dt
    p.vx *= .96; p.vy *= .93
    p.x += p.vx * dt; p.y += p.vy * dt
    if (p.x < 0) p.x += W; if (p.x > W) p.x -= W

    const geoBot = zones.geo.y + zones.geo.h
    if (p.y > geoBot - 4) { p.y = geoBot - 4; p.vy *= -.3 }
    // 산 위 토양 수분은 geo.y보다 위에 있을 수 있음 — hydro.y를 넘으면 증발/유출로 전환
    if (p.y < zones.hydro.y - 4) { p.y = zones.hydro.y - 4; p.vy = Math.abs(p.vy) * .2 }

    // 지표 유출: 해안 쪽으로 흘러 수권으로
    // 산 위 토양 수분(y < geo.y)은 오른쪽으로 흘러 shoreX 넘으면 자동 유출
    if (p.x >= shoreX && p.y < zones.geo.y) {
      p.zone = ZONE.HYDRO; p.state = STATE.LIQUID
      p.y = zones.hydro.y + 8; p.vy = 0.2; p.r = 2; p.alpha = .88
      counters.runoff++; return
    }
    if (Math.random() < getRunoffRate(controls, simSpeed)) {
      p.zone = ZONE.HYDRO; p.state = STATE.LIQUID
      p.x = shoreX + Math.random() * (W - shoreX) * 0.3
      p.y = zones.hydro.y + zones.hydro.h * .5
      p.vy = -.2; p.r = 2; p.alpha = .88
      counters.runoff++; return
    }
    if (Math.random() < .00004 * simSpeed && !isIce) {
      p.zone = ZONE.HYDRO
      p.x = shoreX + Math.random() * (W - shoreX) * 0.2
      p.y = zones.hydro.y + 6; p.vy = -.15; p.r = 2
    }
  }

  p.trail.push({ x: p.x, y: p.y })
  if (p.trail.length > 12) p.trail.shift()
}
