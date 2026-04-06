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
  return {
    atmo:  { y: 0,        h: H * 0.45 },
    hydro: { y: H * 0.45, h: H * 0.40 },
    geo:   { y: H * 0.85, h: H * 0.15 },
  }
}

const SHORE_X_RATIO = 0.52

// 💡 [핵심] 렌더러와 수학 공식을 100% 완벽하게 일치시킨 지형 높이 스캐너!
function getExactGroundY(px: number, W: number, zones: Zones, surfaceY?: Float32Array) {
  const shoreX = W * SHORE_X_RATIO;
  const safeX = Math.max(0, Math.min(W - 1, Math.floor(px)));
  
  if (px <= shoreX) {
    // 육지(산): 렌더러의 surfaceY가 있으면 우선 사용하고, 없으면 동일한 가우스 공식 사용
    if (surfaceY) return surfaceY[safeX];
    const seaLevel = zones.hydro.y;
    const peakX = W * 0.11;
    const peakY = zones.atmo.y + zones.atmo.h * 0.55;
    const dx = (px - peakX) / (W * 0.10);
    const mtn = Math.exp(-dx * dx * 2.2) * (seaLevel - 8 - peakY);
    const dx2 = (px - W * 0.26) / (W * 0.08);
    const ridge = Math.exp(-dx2 * dx2 * 3.0) * (seaLevel - peakY) * 0.35;
    return Math.max(peakY - 10, seaLevel - 8 - mtn - ridge);
  } else {
    // 바다(해저면): surfaceY는 해수면(seaLevel) 정보만 담고 있으므로, 바닥 경사는 직접 계산
    const slopeDepth = zones.hydro.y + Math.min(1, (px - shoreX) / (W * 0.14)) * (zones.geo.y - zones.hydro.y);
    return slopeDepth;
  }
}

export function makeParticle(
  W: number,
  zones: Zones,
  zone?: ParticleZone,
  surfaceY?: Float32Array,
): Particle {
  const shoreX = W * SHORE_X_RATIO;
  let z: ParticleZone = zone as ParticleZone;
  let isSoil = false;
  
  if (!z) {
    const r = Math.random();
    if (r < 0.45) z = ZONE.HYDRO;
    else if (r < 0.70) z = ZONE.ATMO;
    else {
      z = ZONE.GEO;
      if (r < 0.85) isSoil = true;
    }
  }

  let x: number = 0, y: number = 0, state: ParticleState = STATE.LIQUID, vx: number = 0, vy: number = 0;

  if (z === ZONE.ATMO) {
    x = Math.random() * W;
    y = Math.random() * (zones.atmo.y + zones.atmo.h * 0.8);
    state = STATE.VAPOR;
    vx = (Math.random() - .5) * .35; vy = (Math.random() - .5) * .18;
  } else if (z === ZONE.HYDRO) {
    x = shoreX + Math.random() * (W - shoreX);
    const ty = getExactGroundY(x, W, zones, surfaceY);
    y = zones.hydro.y + 5 + Math.random() * (ty - zones.hydro.y - 10);
    state = STATE.LIQUID;
    vx = (Math.random() - .5) * .3; vy = (Math.random() - .5) * .2;
  } else {
    state = STATE.LIQUID;
    if (isSoil) {
      x = Math.random() * shoreX;
      const ty = getExactGroundY(x, W, zones, surfaceY);
      y = ty + 2 + Math.random() * (zones.geo.y - ty);
      vx = 0.1 + Math.random() * 0.1; vy = 0.05 + Math.random() * 0.1;
    } else {
      x = Math.random() * W;
      y = zones.geo.y + 5 + Math.random() * (zones.geo.h - 10);
      vx = (Math.random() - .5) * .1; vy = Math.random() * .1;
    }
  }

  return {
    x, y, state, zone: z, vx, vy,
    r: state === STATE.VAPOR ? 2.5 : (state as ParticleState) === STATE.ICE ? 3 : 2,
    alpha: state === STATE.VAPOR ? 0.80 : 0.92,
    trail: [], age: Math.random() * 200,
    inCloud: false, cloudTimer: 0,
  };
}

export function getEvapRate(c: Controls, speed: number) {
  return Math.max(0, Math.min(1, (c.temp + 20) / 70 + c.veg * .003 - c.human * .001)) * .0018 * speed
}
export function getPrecipRate(c: Controls, speed: number) {
  const humidFactor = Math.max(0, (c.humid - 40) / 60)
  const coldBonus   = c.temp < 10 ? (10 - c.temp) / 30 : 0
  return Math.max(0, humidFactor + coldBonus) * .006 * speed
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
  surfaceY?: Float32Array,
  hydroPct: number = 1.0,
) {
  p.age += dt;
  const isIce = controls.temp < 0;
  const shoreX = W * 0.52;

  // 💡 매 프레임마다 오차 0%의 지형/해저면 스캐닝
  const curGroundY = getExactGroundY(p.x, W, zones, surfaceY);

  // ════════════════════════════════════════════════════════════════
  if (p.zone === ZONE.ATMO) {
    if (p.state === STATE.VAPOR) {
      const windStrength = (15 - controls.temp) * 0.0015;
      const dynamicWindX = Math.max(-0.025, Math.min(0.025, windStrength));
      p.vx += (dynamicWindX + (Math.random() - .5) * .005) * dt;
      
      if (p.x < shoreX && dynamicWindX < 0) {
        const lift = 1.0 - (p.x / shoreX); p.vy -= lift * 0.018 * dt; 
      } else {
        p.vy += (Math.random() - .5) * .007 * dt;
        if (controls.temp > 15) p.vy -= .006 * dt;
      }
      
      p.vx = Math.max(-.8, Math.min(.8, p.vx * .988)); p.vy = Math.max(-.45, Math.min(.45, p.vy * .982));
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 0) p.x += W; if (p.x > W) p.x -= W;

      const cloudCeiling = zones.atmo.y + zones.atmo.h * 0.35;
      if (p.y < cloudCeiling) { p.y = cloudCeiling; p.vy = Math.abs(p.vy) * .5; }

      let localPrecipRate = getPrecipRate(controls, simSpeed);
      if (p.x < shoreX && dynamicWindX < 0) {
        const mountainFactor = 1.0 - (p.x / shoreX); localPrecipRate += mountainFactor * 0.02 * simSpeed; 
      }
      let cloudBase = zones.hydro.y - (controls.humid / 100) * zones.atmo.h * 0.7;
      cloudBase = Math.max(cloudBase, cloudCeiling + 5);

      if (p.y < cloudBase && Math.random() < localPrecipRate) {
        p.state = isIce ? STATE.ICE : STATE.LIQUID;
        p.r = p.state === STATE.ICE ? 3 : 2; p.alpha = 0.88; p.vy = 0.5 + Math.random() * 0.5; counters.prec++;
      } else {
        p.cloudTimer += dt;
        if (p.cloudTimer > 80 + Math.random() * 60) { p.inCloud = !p.inCloud; p.cloudTimer = 0; }
      }
    } else {
      p.vy += 0.08 * 0.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 0) p.x += W; if (p.x > W) p.x -= W;

      const isOcean = p.x >= shoreX;
      const hitY = isOcean ? zones.hydro.y : curGroundY; 

      if (p.y >= hitY) {
        if (isOcean) {
          p.zone = ZONE.HYDRO; p.y = hitY; p.vy = Math.min(1.5, p.vy * 0.5);
        } else {
          p.zone = ZONE.GEO; p.y = hitY + 1.5; p.vx = 0.15 + Math.random() * 0.1; p.vy = 0.1 + Math.random() * 0.1; counters.infil++; 
        }
      }
    }
  } 
  // ════════════════════════════════════════════════════════════════
  else if (p.zone === ZONE.HYDRO) {
    if (p.state === STATE.ICE) {
      if (p.y > zones.hydro.y + 2) { p.vy -= 0.015 * dt; p.vy = Math.max(-0.5, p.vy); } 
      else { p.y = zones.hydro.y + Math.random() * 2; p.vy *= 0.3; }
      p.vx += (Math.random() - 0.5) * 0.005 * dt; 
      if (controls.temp > 0 && Math.random() < controls.temp * 0.005 * simSpeed) { p.state = STATE.LIQUID; p.r = 2; }
    } else {
      p.vx += (Math.random() - 0.5) * 0.01 * dt; p.vy += (Math.random() - 0.5) * 0.01 * dt;
      if (controls.temp > 25) p.vy -= 0.005 * dt; 
      if (controls.temp <= -5 && p.y < zones.hydro.y + 15 && Math.random() < 0.002 * simSpeed) { p.state = STATE.ICE; p.r = 3; }
    }

    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.x > W) p.x -= (W - shoreX); 
    if (p.x < shoreX + 2 && p.y < zones.hydro.y + 10) { p.x = shoreX + 2; p.vx = Math.abs(p.vx) * 0.5; }

    if (p.y > curGroundY - 3) { p.y = curGroundY - 3; p.vy *= -0.5; }
    if (p.state === STATE.LIQUID && p.y < zones.hydro.y) { p.y = zones.hydro.y + 1; p.vy = Math.abs(p.vy) * 0.5; }

    if (p.state === STATE.LIQUID) {
      const evapTemp = Math.max(8, controls.temp + 10); 
      let evapRate = (evapTemp / 50) * 0.006 * simSpeed;
      if (hydroPct < 0.35) evapRate *= 0.1; if (hydroPct < 0.25) evapRate = 0;
      if (Math.random() < evapRate && p.y < zones.hydro.y + 60) { 
        p.zone = ZONE.ATMO; p.state = STATE.VAPOR; p.vy = -(0.5 + Math.random() * 0.5); p.r = 2.5; p.alpha = 0.7; counters.evap++;
      }
    }
  } 
  // ════════════════════════════════════════════════════════════════
  else {
    const isSoil = p.y < zones.geo.y; 
    
    if (isSoil) {
      const baseFlow = 0.035; const vegSlowdown = (controls.veg / 100) * 0.025; const humanAccel = (controls.human / 100) * 0.20; 
      p.vx += (baseFlow - vegSlowdown + humanAccel) * dt; p.vy += 0.015 * dt; 
      if (controls.veg > 0 && Math.random() < (controls.veg / 100) * 0.0012 * simSpeed) {
        p.zone = ZONE.ATMO; p.state = STATE.VAPOR; p.vy = -(0.5 + Math.random() * 0.4); p.r = 2.5; p.alpha = 0.7; counters.evap++; return;
      }
    } else {
      p.vx += 0.01 * dt; p.vy += (Math.random() - 0.5) * 0.01 * dt; 
    }

    const frictionX = isSoil ? Math.min(0.99, 0.90 + (controls.human / 100) * 0.09) : 0.88;
    p.vx *= frictionX; p.vy *= isSoil ? 0.94 : 0.88; 
    p.x += p.vx * dt; p.y += p.vy * dt;

    if (p.x < 0) { p.x = 0; p.vx = Math.abs(p.vx); }
    const geoBot = zones.geo.y + zones.geo.h;
    if (p.y > geoBot - 4) { p.y = geoBot - 4; p.vy *= -0.3; }

    if (p.y < curGroundY + 1) { p.y = curGroundY + 1; p.vy = Math.abs(p.vy) * 0.5; }

    if (p.x >= shoreX) {
      if (p.y <= curGroundY + 5) {
        p.zone = ZONE.HYDRO; p.state = STATE.LIQUID; p.r = 2; p.alpha = 0.88;
        if (isSoil) {
          p.y = zones.hydro.y + 2 + Math.random() * 4; p.vx = 0.3 + (controls.human / 100) * 1.5; p.vy = 0.3; counters.runoff++;
        } else {
          p.vx = 0.1; p.vy = -0.1; 
        }
        return;
      } else {
        p.vx += 0.02 * dt; p.vy -= 0.01 * dt;
      }
    }

    if (Math.random() < getRunoffRate(controls, simSpeed) * 0.15) { 
      p.zone = ZONE.HYDRO; p.state = STATE.LIQUID; p.x = shoreX + Math.random() * (W - shoreX) * 0.2; p.y = zones.hydro.y + zones.hydro.h * 0.5; p.vy = -0.1; p.r = 2; p.alpha = 0.88; counters.runoff++; return;
    }
  }
}