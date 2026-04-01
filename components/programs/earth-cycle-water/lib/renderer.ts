import { Particle, Zones, Controls, STATE, ZONE, getEvapRate, getPrecipRate, getInfilRate } from './simulation'

// ── 상수: simulation.ts의 SHORE_X_RATIO와 반드시 동일하게 유지 ──────────────
const SHORE_X_RATIO = 0.52

export interface TerrainGeometry {
  surfaceY:       Float32Array   // 각 x픽셀의 지형 표면 y
  mountainPeakX:  number
  mountainPeakY:  number
  seaLevel:       number         // = zones.hydro.y
  undergroundY:   number         // = zones.geo.y
  snowLineY:      number
  shoreTopX:      number         // 대각선 해안 상단 x (지표면)
  shoreBottomX:   number         // 대각선 해안 하단 x (지권 상단)
}

export function buildTerrainGeometry(W: number, H: number, zones: Zones): TerrainGeometry {
  const seaLevel    = zones.hydro.y      // 해수면 = hydro 존 상단
  const geoTop      = zones.geo.y        // 지권 상단

  // ── 산 위치: 더 작고 낮게, 왼쪽 상단에 집중 ──────────────────────────────
  const peakX       = W * 0.11                              
  const peakY       = zones.atmo.y + zones.atmo.h * 0.55   
  const snowLineY   = peakY + (seaLevel - peakY) * 0.52  

  // ── 대각선 해안선 ──────────────────────────────────────────────────────────
  const shoreTopX    = W * SHORE_X_RATIO
  const shoreBottomX = W * (SHORE_X_RATIO + 0.14)  

  const N = Math.ceil(W) + 1
  const surfaceY = new Float32Array(N)

  for (let x = 0; x < N; x++) {
    const t = x / W

    if (t <= SHORE_X_RATIO) {
      // ── 왼쪽 산지 영역 ────────────────────────────────────────────────────
      const dx   = (x - peakX) / (W * 0.10)
      const mtn  = Math.exp(-dx * dx * 2.2) * (seaLevel - 8 - peakY)
      const dx2  = (x - W * 0.26) / (W * 0.08)
      const ridge = Math.exp(-dx2 * dx2 * 3.0) * (seaLevel - peakY) * 0.35

      // 💡 수정 1: 평지가 바다에 잠기지 않도록, 기본 땅 높이를 해수면보다 8px 높임!
      surfaceY[x] = Math.max(peakY - 10, seaLevel - 8 - mtn - ridge)

    } else {
      // ── 오른쪽: 해수면 (바다) ────────────────────────────────────────────
      surfaceY[x] = seaLevel
    }
  }

  return {
    surfaceY, mountainPeakX: peakX, mountainPeakY: peakY,
    seaLevel, undergroundY: geoTop, snowLineY, shoreTopX, shoreBottomX,
  }
}

// ── 마스터 드로우 ────────────────────────────────────────────────────────────
export function drawBackground(
  ctx:     CanvasRenderingContext2D,
  W:       number,
  H:       number,
  zones:   Zones,
  simTime: number,
  terrain: TerrainGeometry,
  temp:    number,
  vegLevel:   number = 50,
  humanLevel: number = 0,
) {
  ctx.clearRect(0, 0, W, H)
  drawSky(ctx, W, zones, temp)
  drawUnderground(ctx, W, H, zones, terrain)
  drawTerrain(ctx, W, H, zones, terrain)
  drawOcean(ctx, W, H, zones, terrain, simTime)
  drawSnowCap(ctx, terrain, temp)
  drawVegetation(ctx, W, terrain, vegLevel, humanLevel)
  drawAnnotations(ctx, W, zones, terrain)
}

// ── 하늘 ─────────────────────────────────────────────────────────────────────
function drawSky(ctx: CanvasRenderingContext2D, W: number, zones: Zones, temp: number) {
  const skyBottom = zones.hydro.y
  const warmth    = Math.max(0, (temp - 10) / 40)
  const coldness  = Math.max(0, (-temp) / 20)

  const skyG = ctx.createLinearGradient(0, 0, 0, skyBottom)
  if (coldness > 0.3) {
    skyG.addColorStop(0, '#1a1530'); skyG.addColorStop(0.5, '#2e2c4a'); skyG.addColorStop(1, '#6878a2')
  } else {
    const r0 = Math.round(8  + warmth * 22), g0 = Math.round(18  + warmth * 8),  b0 = Math.round(48  - warmth * 18)
    const r1 = Math.round(28 + warmth * 55), g1 = Math.round(95  + warmth * 38), b1 = Math.round(175 - warmth * 38)
    const r2 = Math.round(90 + warmth * 75), g2 = Math.round(150 + warmth * 38), b2 = Math.round(200 - warmth * 38)
    skyG.addColorStop(0,   `rgb(${r0},${g0},${b0})`)
    skyG.addColorStop(0.45,`rgb(${r1},${g1},${b1})`)
    skyG.addColorStop(1,   `rgb(${r2},${g2},${b2})`)
  }
  ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, skyBottom)

  // 별
  ctx.save(); ctx.globalAlpha = 0.10 + coldness * 0.40
  for (let s = 0; s < 90; s++) {
    const sx = (s * 137.508) % W, sy = (s * 53.3) % (zones.atmo.h * 0.65)
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx, sy, 0.4 + (s % 4) * 0.28, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()

  // 태양
  if (warmth > 0.15 && coldness < 0.1) {
    const sx = W * 0.75, sy = zones.atmo.h * 0.18
    ctx.save()
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 85)
    sg.addColorStop(0, `rgba(255,240,170,${0.15 + warmth * 0.14})`)
    sg.addColorStop(0.4, `rgba(255,195,90,${0.07 + warmth * 0.07})`)
    sg.addColorStop(1, 'rgba(255,195,90,0)')
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 85, 0, Math.PI * 2); ctx.fill()
    ctx.globalAlpha = 0.50 + warmth * 0.22
    ctx.fillStyle = `rgb(255,${Math.round(222 + warmth * 22)},${Math.round(148 - warmth * 50)})`
    ctx.beginPath(); ctx.arc(sx, sy, 13, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }

  // 지평선 glow
  ctx.save()
  const hg = ctx.createLinearGradient(0, skyBottom - 42, 0, skyBottom)
  hg.addColorStop(0, 'rgba(100,180,255,0)')
  hg.addColorStop(1, `rgba(${Math.round(72+warmth*55)},${Math.round(152+warmth*28)},${Math.round(212-warmth*55)},0.20)`)
  ctx.fillStyle = hg; ctx.fillRect(0, skyBottom - 42, W, 42)
  ctx.restore()
}

// ── 지하층 (지권) ────────────────────────────────────────────────────────────
function drawUnderground(ctx: CanvasRenderingContext2D, W: number, H: number, zones: Zones, terrain: TerrainGeometry) {
  const geoTop = zones.geo.y
  const { shoreBottomX } = terrain

  // 전체 지하 직사각형 채우기
  const geoG = ctx.createLinearGradient(0, geoTop, 0, H)
  geoG.addColorStop(0,    '#3a2010')
  geoG.addColorStop(0.18, '#2c1a0c')
  geoG.addColorStop(0.42, '#1e1008')
  geoG.addColorStop(0.70, '#160c06')
  geoG.addColorStop(1,    '#0e0804')
  ctx.fillStyle = geoG; ctx.fillRect(0, geoTop, W, H - geoTop)

  // 지질 층리선
  ctx.save()
  ;[0.18, 0.42, 0.68].forEach((f, i) => {
    const y = geoTop + (H - geoTop) * f
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(185,135,75,0.12)' : 'rgba(105,72,42,0.09)'
    ctx.lineWidth = i % 2 === 0 ? 1.5 : 1; ctx.setLineDash([8, 14])
    ctx.beginPath()
    for (let x = 0; x <= W; x += 5) {
      const j = Math.sin(x * 0.042 + i * 2.3) * 2.5 + Math.cos(x * 0.019 + i) * 1.5
      x === 0 ? ctx.moveTo(x, y + j) : ctx.lineTo(x, y + j)
    }
    ctx.stroke()
  })
  ctx.setLineDash([]); ctx.restore()

  // 암석 질감 점들
  ctx.save(); ctx.globalAlpha = 0.08
  for (let r = 0; r < 180; r++) {
    const rx = (r * 137.5) % W, ry = geoTop + 6 + (r * 71.3) % (H - geoTop - 12)
    const rw = 2.5 + (r % 5) * 2, rh = 1.8 + (r % 3) * 1.3
    ctx.fillStyle = ['#c49a6c','#8a5a30','#6b4020','#a07040','#d4aa80'][r % 5]
    ctx.beginPath(); ctx.ellipse(rx, ry, rw, rh, (r * 0.65) % Math.PI, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()

  // 지하수 대수층
  ctx.save()
  const gH = H - geoTop
  ;[
    { x: W * 0.18, y: geoTop + gH * 0.25, rx: W * 0.12, ry: 8  },
    { x: W * 0.58, y: geoTop + gH * 0.28, rx: W * 0.09, ry: 7  },
    { x: W * 0.38, y: geoTop + gH * 0.62, rx: W * 0.15, ry: 10 },
    { x: W * 0.78, y: geoTop + gH * 0.60, rx: W * 0.08, ry: 6  },
  ].forEach(gw => {
    const gwG = ctx.createRadialGradient(gw.x, gw.y, 0, gw.x, gw.y, gw.rx)
    gwG.addColorStop(0,   'rgba(55,125,195,0.22)')
    gwG.addColorStop(0.6, 'rgba(28,75,155,0.11)')
    gwG.addColorStop(1,   'rgba(18,55,115,0)')
    ctx.fillStyle = gwG
    ctx.beginPath(); ctx.ellipse(gw.x, gw.y, gw.rx, gw.ry, 0, 0, Math.PI * 2); ctx.fill()
  })
  ctx.restore()

  // ── 지권 상단 — 산 하단(지표 아래)부터 자연스럽게 이어지는 경계 ──────────
  // 왼쪽(산 아래)은 지형 그라데이션과 이어지게, 오른쪽은 울퉁불퉁
  ctx.save()
  // 지권 상단 배경: 산 아래 → 지권 전환을 부드럽게
  const transG = ctx.createLinearGradient(0, geoTop - 18, 0, geoTop + 12)
  transG.addColorStop(0, 'rgba(58,34,16,0)')       // 산 하단색 (투명)
  transG.addColorStop(0.5, 'rgba(46,26,12,0.55)')  // 전환
  transG.addColorStop(1, 'rgba(46,26,12,0)')       // 지권 상단
  ctx.fillStyle = transG; ctx.fillRect(0, geoTop - 18, W, 30)

  // 경계선: 울퉁불퉁 불규칙
  ctx.strokeStyle = 'rgba(155,100,55,0.40)'; ctx.lineWidth = 1.5
  ctx.beginPath()
  for (let x = 0; x <= W; x += 3) {
    const j = Math.sin(x * 0.058) * 3.5 + Math.cos(x * 0.027) * 2.0 + Math.sin(x * 0.12) * 1.2
    x === 0 ? ctx.moveTo(x, geoTop + j) : ctx.lineTo(x, geoTop + j)
  }
  ctx.stroke(); ctx.restore()
}

// ── 지형 (산 + 육지) ─────────────────────────────────────────────────────────
function drawTerrain(ctx: CanvasRenderingContext2D, W: number, H: number, zones: Zones, terrain: TerrainGeometry) {
  const { surfaceY, seaLevel, undergroundY, shoreTopX, shoreBottomX, mountainPeakY } = terrain
  const N = surfaceY.length

  // ── 육지 폴리곤 ──────────────────────────────────────────────────────────
  // 지표면을 따라 산 윤곽을 그린 뒤, 대각선 해안선으로 내려와 지권 상단을 따라 왼쪽으로 닫음
  ctx.save()
  ctx.beginPath()

  // 왼쪽 하단 모서리 → 지표 왼쪽 끝
  ctx.moveTo(0, undergroundY)
  // 지권 상단을 shoreBottomX까지
  ctx.lineTo(shoreBottomX, undergroundY)
  // 대각선 해안: 지권 상단(shoreBottomX) → 지표면(shoreTopX) ← 핵심 사선
  ctx.lineTo(shoreTopX, seaLevel)
  // 지표면을 왼쪽으로 트레이스
  for (let x = Math.floor(shoreTopX); x >= 0; x--) {
    ctx.lineTo(x, Math.min(surfaceY[x], seaLevel))
  }
  ctx.closePath()

  // ── 색상: 정상(초록) → 중간 사면(연두→갈색) → 지권 경계(짙은 갈색) ──────
  // 수직 그라데이션으로 mountainPeakY(상단)부터 undergroundY(하단)까지
  const landG = ctx.createLinearGradient(0, mountainPeakY, 0, undergroundY)
  landG.addColorStop(0,    '#3a5228')   // 정상: 짙은 초록 (암석/관목)
  landG.addColorStop(0.10, '#4a6432')   // 상부 사면
  landG.addColorStop(0.28, '#5e7a3c')   // 중부 사면 초록
  landG.addColorStop(0.48, '#7a8840')   // 하부 사면 (연두→황록)
  landG.addColorStop(0.64, '#8a7245')   // 전이: 황록→갈색
  landG.addColorStop(0.78, '#7a5535')   // 갈색 토양
  landG.addColorStop(0.90, '#5c3e22')   // 짙은 갈색
  landG.addColorStop(1,    '#3d2410')   // 지하 경계: 매우 짙은 갈색
  ctx.fillStyle = landG; ctx.fill()
  ctx.restore()

  // ── 암석 하이라이트 (가파른 사면) ────────────────────────────────────────
  ctx.save(); ctx.globalAlpha = 0.12
  for (let x = 4; x < shoreTopX; x += 14) {
    const xi = Math.min(Math.round(x), N - 1)
    const sy = surfaceY[xi]
    const distFromPeak = Math.abs(x - terrain.mountainPeakX)
    // 정상 근처에서만 암석 하이라이트
    if (distFromPeak > W * 0.22 || sy >= seaLevel - 20) continue
    const rg = ctx.createLinearGradient(x, sy, x + 6, sy + 30)
    rg.addColorStop(0, 'rgba(210,195,155,0.5)'); rg.addColorStop(1, 'rgba(210,195,155,0)')
    ctx.fillStyle = rg
    ctx.beginPath()
    ctx.moveTo(x, sy); ctx.lineTo(x + 5, sy + 4); ctx.lineTo(x + 3, sy + 28); ctx.lineTo(x, sy + 22)
    ctx.closePath(); ctx.fill()
  }
  ctx.restore()

  // ── 지표면 선 ─────────────────────────────────────────────────────────────
  ctx.save()
  const surfG = ctx.createLinearGradient(0, 0, shoreTopX, 0)
  surfG.addColorStop(0,   'rgba(150,210,110,0.55)')
  surfG.addColorStop(0.75,'rgba(110,170,75,0.45)')
  surfG.addColorStop(1,   'rgba(80,130,50,0.20)')
  ctx.strokeStyle = surfG; ctx.lineWidth = 1.5
  ctx.beginPath()
  for (let x = 0; x <= Math.floor(shoreTopX); x++) {
    const sy = surfaceY[Math.min(x, N - 1)]
    x === 0 ? ctx.moveTo(x, sy) : ctx.lineTo(x, sy)
  }
  ctx.stroke(); ctx.restore()

  // ── 대각선 해안 경계선 ────────────────────────────────────────────────────
  ctx.save()
  const shoreG = ctx.createLinearGradient(shoreTopX, seaLevel, shoreBottomX, undergroundY)
  shoreG.addColorStop(0,   'rgba(155,195,230,0.50)')
  shoreG.addColorStop(0.5, 'rgba(130,150,180,0.35)')
  shoreG.addColorStop(1,   'rgba(100,110,130,0.20)')
  ctx.strokeStyle = shoreG; ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(shoreTopX, seaLevel)
  ctx.lineTo(shoreBottomX, undergroundY)
  ctx.stroke()
  ctx.restore()
}

// ── 바다 (수권) ──────────────────────────────────────────────────────────────
function drawOcean(ctx: CanvasRenderingContext2D, W: number, H: number, zones: Zones, terrain: TerrainGeometry, simTime: number) {
  const { seaLevel, undergroundY, shoreTopX, shoreBottomX } = terrain

  // ── 바다 폴리곤: 곡선 해안선으로 자연스럽게 ──────────────────────────────
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(shoreTopX, seaLevel)
  ctx.lineTo(W, seaLevel)
  ctx.lineTo(W, undergroundY)
  // 지하-바다 경계: 울퉁불퉁 곡선
  ctx.bezierCurveTo(
    W * 0.75, undergroundY - 6,
    shoreBottomX + (W - shoreBottomX) * 0.3, undergroundY + 4,
    shoreBottomX, undergroundY
  )
  // 대각선 해안: 직선 대신 부드러운 곡선
  ctx.bezierCurveTo(
    shoreBottomX - 10, undergroundY - (undergroundY - seaLevel) * 0.5,
    shoreTopX + 8,     seaLevel + (undergroundY - seaLevel) * 0.35,
    shoreTopX, seaLevel
  )
  ctx.closePath()

  const oG = ctx.createLinearGradient(0, seaLevel, 0, undergroundY)
  oG.addColorStop(0,    '#1a5f92')
  oG.addColorStop(0.25, '#0e3d6b')
  oG.addColorStop(0.62, '#082a4e')
  oG.addColorStop(1,    '#051e38')
  ctx.fillStyle = oG; ctx.fill()
  ctx.restore()

  // 파도 표면선
  const wo = (simTime * 0.012) % (Math.PI * 2)
  ctx.save()
  const wG = ctx.createLinearGradient(shoreTopX, 0, W, 0)
  wG.addColorStop(0,    'rgba(79,195,247,0)')
  wG.addColorStop(0.06, 'rgba(79,195,247,0.52)')
  wG.addColorStop(0.80, 'rgba(120,220,255,0.40)')
  wG.addColorStop(1,    'rgba(79,195,247,0.16)')
  ctx.strokeStyle = wG; ctx.lineWidth = 1.5
  ctx.beginPath()
  for (let x = Math.floor(shoreTopX); x <= W; x += 5) {
    const wy = seaLevel + Math.sin(x * 0.026 + wo) * 2.2 + Math.cos(x * 0.041 + wo * 1.3) * 1.0
    x === Math.floor(shoreTopX) ? ctx.moveTo(x, wy) : ctx.lineTo(x, wy)
  }
  ctx.stroke()

  // 수중 shimmer
  ctx.globalAlpha = 0.05
  for (let i = 0; i < 4; i++) {
    const shimY = seaLevel + 10 + i * 14
    const sg = ctx.createLinearGradient(shoreTopX, 0, W, 0)
    sg.addColorStop(0, 'rgba(100,200,255,0)')
    sg.addColorStop(0.3 + i * 0.08, 'rgba(100,200,255,0.7)')
    sg.addColorStop(1, 'rgba(100,200,255,0)')
    ctx.strokeStyle = sg; ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = Math.floor(shoreTopX); x <= W; x += 6) {
      const sy = shimY + Math.sin(x * 0.032 + wo + i * 0.72) * 2.5
      x === Math.floor(shoreTopX) ? ctx.moveTo(x, sy) : ctx.lineTo(x, sy)
    }
    ctx.stroke()
  }
  ctx.restore()

  // 바다-지권 경계: 울퉁불퉁 곡선
  ctx.save()
  ctx.strokeStyle = 'rgba(55,100,170,0.40)'; ctx.lineWidth = 1.5
  ctx.beginPath()
  for (let x = Math.floor(shoreBottomX); x <= W; x += 5) {
    const jitter = Math.sin(x * 0.055) * 4.5 + Math.cos(x * 0.028) * 2.5
    x === Math.floor(shoreBottomX) ? ctx.moveTo(x, undergroundY + jitter) : ctx.lineTo(x, undergroundY + jitter)
  }
  ctx.stroke(); ctx.restore()
}

// ── 빙하 — 자연스러운 적설 (넓은 범위, 부드러운 경계) ──────────────────────
function drawSnowCap(ctx: CanvasRenderingContext2D, terrain: TerrainGeometry, temp: number) {
  const { surfaceY, snowLineY, mountainPeakY, mountainPeakX } = terrain
  const N = surfaceY.length

  // 온도: 8°C 이하부터 시작, -10°C에 완전히 덮임 (기존보다 넓은 온도 범위)
  const snowAlpha = Math.max(0, Math.min(1, (-temp + 8) / 18))
  if (snowAlpha < 0.01) return

  // 픽셀별 눈 두께 계산 — 정상에서 snowLineY까지 연속적으로
  // 정확한 경계 대신 snowLine에서 아래로 갈수록 서서히 페이드
  const snowDepth = snowLineY - mountainPeakY  // 수직 눈 범위

  // ── 레이어 1: 깊은 눈 (정상 ~ snowLine * 0.6) ─────────────────────────
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(0, mountainPeakY + snowDepth * 1.1)
  for (let x = 0; x < N; x++) {
    const sy = surfaceY[x]
    // snowLine보다 높은 곳은 눈으로 덮음, 아래로 갈수록 지형 표면을 따라감
    const snowSurface = Math.min(sy, snowLineY)
    if (x === 0) ctx.lineTo(x, snowSurface)
    else ctx.lineTo(x, snowSurface)
  }
  ctx.lineTo(N - 1, mountainPeakY + snowDepth * 1.1)
  ctx.closePath()
  ctx.clip()

  // 정상→snowLine 수직 그라데이션
  const g1 = ctx.createLinearGradient(0, mountainPeakY, 0, snowLineY)
  g1.addColorStop(0,    `rgba(255,255,255,${snowAlpha * 0.96})`)
  g1.addColorStop(0.30, `rgba(240,250,255,${snowAlpha * 0.88})`)
  g1.addColorStop(0.58, `rgba(220,240,255,${snowAlpha * 0.65})`)
  g1.addColorStop(0.80, `rgba(200,228,255,${snowAlpha * 0.35})`)
  g1.addColorStop(1,    `rgba(185,218,255,0)`)
  ctx.fillStyle = g1
  ctx.fillRect(0, mountainPeakY, N, snowLineY - mountainPeakY + 2)
  ctx.restore()

  // ── 레이어 2: 표면 광택 (정상 주변 밝은 하이라이트) ─────────────────────
  ctx.save()
  const glowR = ctx.createRadialGradient(mountainPeakX, mountainPeakY, 0, mountainPeakX, mountainPeakY, snowDepth * 0.55)
  glowR.addColorStop(0,   `rgba(255,255,255,${snowAlpha * 0.55})`)
  glowR.addColorStop(0.5, `rgba(240,248,255,${snowAlpha * 0.20})`)
  glowR.addColorStop(1,   'rgba(240,248,255,0)')
  ctx.fillStyle = glowR
  ctx.beginPath(); ctx.arc(mountainPeakX, mountainPeakY, snowDepth * 0.55, 0, Math.PI * 2); ctx.fill()
  ctx.restore()

  // ── 레이어 3: 불규칙 경계 (눈 가장자리 자연스럽게) ──────────────────────
  // snowLine 근처에서 작은 눈 덩어리들로 경계를 부드럽게
  ctx.save()
  ctx.globalAlpha = snowAlpha * 0.40
  for (let x = 0; x < N; x += 4) {
    const sy = surfaceY[x]
    if (sy > snowLineY + 6 || sy < mountainPeakY) continue
    // snowLine에 가까울수록 작고 투명한 눈 덩어리
    const distToLine = Math.max(0, snowLineY - sy)
    const blobAlpha = Math.min(1, distToLine / 20)
    const blobR = 3 + (x % 5) * 1.5
    ctx.globalAlpha = snowAlpha * blobAlpha * 0.50
    ctx.fillStyle = '#e8f4ff'
    ctx.beginPath(); ctx.arc(x, sy + 2, blobR, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()

  // ── 레이어 4: 위쪽 눈 표면 광택선 ──────────────────────────────────────
  ctx.save()
  ctx.globalAlpha = snowAlpha * 0.22
  ctx.strokeStyle = '#f0f8ff'; ctx.lineWidth = 1.0
  ctx.beginPath()
  for (let x = 0; x < N; x++) {
    const sy = surfaceY[x]
    if (sy > snowLineY) continue
    x === 0 ? ctx.moveTo(x, sy) : ctx.lineTo(x, sy)
  }
  ctx.stroke()
  ctx.restore()
}

// ── 식생 (나무 실루엣) 및 인간 활동 (도시화) ──────────────────────────────────
export function drawVegetation(
  ctx: CanvasRenderingContext2D,
  W: number,
  terrain: TerrainGeometry,
  vegLevel: number,
  humanLevel: number,
) {
  const { surfaceY, snowLineY, seaLevel, shoreTopX, mountainPeakX } = terrain
  const N = surfaceY.length
  
  // 산지 나무들은 인간 활동의 영향을 아주 적게 받음 (기존처럼 유지)
  const effectiveVeg = Math.max(0, vegLevel - humanLevel * 0.10)

  const treeLineMultiplier = 0.5 - (effectiveVeg / 100) * 0.4;
  const treeLine = snowLineY + (seaLevel - snowLineY) * Math.max(0.1, treeLineMultiplier);
  const treeSpacing = Math.max(4, Math.round(35 - effectiveVeg * 0.31))

  // ── 🌲 나무 렌더링 ────────────────────────────────────────────────────────
  ctx.save()
  for (let x = 4; x < shoreTopX - 4; x += treeSpacing) {
    const xi = Math.min(Math.round(x), N - 1)
    const sy = surfaceY[xi]
    
    if (sy > seaLevel - 1 || sy < treeLine) continue
    if (effectiveVeg < 5) continue

    // 💡 핵심 추가: 도시가 건설되는 평지 구역(해안가 쪽)의 나무 학살 로직
    const isUrbanZone = x > shoreTopX * 0.55; // 산기슭을 벗어난 평지 구역 판별
    if (isUrbanZone && humanLevel > 5) {
      // humanLevel이 85만 되어도 평지의 나무 생존율은 0%가 됨 (완전 벌채)
      const survivalChance = Math.max(0, 1.0 - (humanLevel / 85)); 
      
      // x좌표를 이용해 나무마다 고유한 난수(Hash) 생성하여 깜빡임 방지
      const pseudoRandom = ((x * 137) % 100) / 100; 
      
      // 생존 확률에 들지 못한 나무는 그리지 않고 건너뜀 (베어짐)
      if (pseudoRandom > survivalChance) continue; 
    }

    const yOffset = ((x * 13) % 6) - 3;
    const drawY = sy + yOffset;

    const tH = 10 + ((x * 37 + 13) % 12) 
    const tW = tH * 0.45
    const jx = ((x * 17) % 7) - 3
    const distPeak = Math.abs(x - mountainPeakX) / (W * 0.3)
    
    ctx.globalAlpha = 0.60 + (effectiveVeg / 100) * 0.40

    ctx.fillStyle = '#3a2810'
    ctx.fillRect(x + jx - 1, drawY + tH * 0.65, 2, tH * 0.35)

    ctx.fillStyle = distPeak < 0.4 ? '#243c18' : '#325020'
    ctx.beginPath()
    ctx.moveTo(x + jx, drawY)
    ctx.lineTo(x + jx - tW, drawY + tH)
    ctx.lineTo(x + jx + tW, drawY + tH)
    ctx.closePath(); ctx.fill()

    if (tH > 11) {
      ctx.fillStyle = distPeak < 0.4 ? '#2e4e22' : '#3d6028'
      ctx.beginPath()
      ctx.moveTo(x + jx, drawY - tH * 0.35)
      ctx.lineTo(x + jx - tW * 0.70, drawY + tH * 0.35)
      ctx.lineTo(x + jx + tW * 0.70, drawY + tH * 0.35)
      ctx.closePath(); ctx.fill()
    }
  }
  ctx.restore()

  // ── 🏭 인간 활동: 건물/공장 (극적인 도시화) ─────────────────────────────
  if (humanLevel < 10) return
  
  const buildingCount = Math.floor(humanLevel / 4.5) 
  ctx.save()
  
  const landEnd = shoreTopX * 0.98
  const landStart = shoreTopX * 0.65

  for (let bi = 0; bi < buildingCount; bi++) {
    const bx = landStart + (landEnd - landStart) * (bi / Math.max(1, buildingCount - 1))
    const xi = Math.min(Math.round(bx), N - 1)
    const sy = surfaceY[xi]
    
    if (sy > seaLevel) continue
    
    const isFactory = bi % 4 === 0 
    
    const heightBonus = (humanLevel / 100) * 12
    const bW = isFactory ? 14 : 9 + (bi % 3)
    const bH = isFactory ? (16 + heightBonus) : (12 + (bi % 4) * 4 + heightBonus)
    
    ctx.globalAlpha = 0.65 + (humanLevel / 100) * 0.35

    if (isFactory) {
      ctx.fillStyle = '#4a4a5a'
      ctx.fillRect(bx - bW / 2, sy - bH, bW, bH)
      ctx.fillStyle = '#606070'
      ctx.fillRect(bx - bW / 2, sy - bH, bW, 3)
      
      ctx.fillStyle = '#383848'
      ctx.fillRect(bx - 5, sy - bH - 12, 4, 12)
      ctx.fillRect(bx + 2, sy - bH - 8, 3, 8)
      
      if (humanLevel > 25) {
        const smokeLayers = Math.floor(humanLevel / 20) + 1
        ctx.globalAlpha = (humanLevel / 100) * 0.4
        for (let si = 0; si < smokeLayers; si++) {
          ctx.fillStyle = `rgba(${120 + si * 15}, ${120 + si * 15}, ${120 + si * 15}, ${0.7 - si * 0.15})`
          ctx.beginPath()
          ctx.arc(bx - 3 + si * 1.5, sy - bH - 14 - si * 9, 4 + si * 3.5, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.globalAlpha = 0.65 + (humanLevel / 100) * 0.35 
      }
      
      ctx.fillStyle = 'rgba(255,210,80,0.65)'
      ctx.fillRect(bx - 4, sy - bH + 6, 3, 3)
      ctx.fillRect(bx + 2, sy - bH + 6, 3, 3)
      
    } else {
      ctx.fillStyle = '#3e4452'
      ctx.fillRect(bx - bW / 2, sy - bH, bW, bH)
      
      ctx.fillStyle = '#4e5462'
      ctx.beginPath()
      ctx.moveTo(bx - bW / 2 - 1, sy - bH)
      ctx.lineTo(bx, sy - bH - 5)
      ctx.lineTo(bx + bW / 2 + 1, sy - bH)
      ctx.closePath(); ctx.fill()
      
      ctx.fillStyle = `rgba(160,205,255,${0.4 + (humanLevel / 100) * 0.4})`
      for (let wy = sy - bH + 4; wy < sy - 4; wy += 5) {
        ctx.fillRect(bx - 3, wy, 2, 2)
        ctx.fillRect(bx + 1, wy, 2, 2)
      }
    }
  }
  ctx.restore()
}

// ── 캔버스 주석 텍스트 ──────────────────────────────────────────────────────
function drawAnnotations(ctx: CanvasRenderingContext2D, W: number, zones: Zones, terrain: TerrainGeometry) {
  ctx.save()
  ctx.font = '700 8px "Space Mono", monospace'
  ctx.textBaseline = 'middle'; ctx.globalAlpha = 0.30

  ctx.fillStyle = '#c8dce8'; ctx.textAlign = 'center'
  ctx.fillText('▲ 산지 (지권 노출)', terrain.mountainPeakX, terrain.mountainPeakY - 10)

  ctx.fillStyle = '#6ab8e0'
  ctx.fillText('바다 (수권)', W * 0.80, terrain.seaLevel + 18)

  ctx.fillStyle = '#c49a6c'
  const geoMidY = zones.geo.y + (zones.geo.h ?? 50) * 0.42
  ctx.fillText('지하 지층 (지권)', W * 0.50, geoMidY)

  ctx.restore()
}

// ── 구름 ────────────────────────────────────────────────────────────────────
export function drawClouds(ctx: CanvasRenderingContext2D, particles: Particle[]) {
  const vp = particles.filter(p => p.zone === ZONE.ATMO && p.inCloud)
  if (vp.length < 3) return
  const visited = new Set<Particle>()
  for (const p of vp) {
    if (visited.has(p)) continue
    const nb = vp.filter(q => !visited.has(q) && Math.hypot(q.x - p.x, q.y - p.y) < 48)
    if (nb.length < 2) continue
    nb.forEach(q => visited.add(q))
    const scale = Math.min(1, nb.length / 8)
    ctx.save()
    ctx.globalAlpha = 0.09 + scale * 0.09; ctx.fillStyle = '#d0e8f8'
    for (const q of nb) { ctx.beginPath(); ctx.arc(q.x, q.y, 11 + scale * 7, 0, Math.PI * 2); ctx.fill() }
    ctx.globalAlpha = 0.05; ctx.fillStyle = '#fff'
    for (const q of nb) { ctx.beginPath(); ctx.arc(q.x, q.y - 4, 5 + scale * 3, 0, Math.PI * 2); ctx.fill() }
    ctx.restore()
  }
}

// ── 입자 렌더링 ──────────────────────────────────────────────────────────────
export function drawParticle(ctx: CanvasRenderingContext2D, p: Particle) {
  if (p.trail.length > 2) {
    ctx.save(); ctx.beginPath(); ctx.moveTo(p.trail[0].x, p.trail[0].y)
    for (let i = 1; i < p.trail.length; i++) ctx.lineTo(p.trail[i].x, p.trail[i].y)
    ctx.strokeStyle = p.state === STATE.VAPOR
      ? 'rgba(168,216,240,.18)'
      : p.state === STATE.ICE
      ? 'rgba(214,240,255,.22)'
      : p.zone === ZONE.GEO
      ? 'rgba(29,233,182,.40)'  // 추가: 지권(지하수) 이동 경로도 튀는 청록색으로 표시
      : 'rgba(58,159,214,.20)'
    ctx.lineWidth = 1; ctx.stroke(); ctx.restore()
  }

  ctx.save(); ctx.globalAlpha = p.alpha
  if (p.state === STATE.VAPOR) {
    // 내부 밝은 코어 + 외곽 글로우 두 레이어로 가시성 향상
    const gInner = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 1.2)
    gInner.addColorStop(0, 'rgba(200,235,255,0.95)'); gInner.addColorStop(1, 'rgba(168,216,240,0.60)')
    ctx.fillStyle = gInner; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 1.2, 0, Math.PI * 2); ctx.fill()
    const gOuter = ctx.createRadialGradient(p.x, p.y, p.r * 0.8, p.x, p.y, p.r * 3.2)
    gOuter.addColorStop(0, 'rgba(140,210,245,0.35)'); gOuter.addColorStop(1, 'rgba(140,210,245,0)')
    ctx.fillStyle = gOuter; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2); ctx.fill()
  } else if (p.state === STATE.ICE) {
    // 얼음 글로우 배경
    const iglow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.2)
    iglow.addColorStop(0, 'rgba(200,240,255,0.30)'); iglow.addColorStop(1, 'rgba(200,240,255,0)')
    ctx.fillStyle = iglow; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#e8f8ff'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(p.x - p.r, p.y); ctx.lineTo(p.x + p.r, p.y)
    ctx.moveTo(p.x, p.y - p.r); ctx.lineTo(p.x, p.y + p.r)
    ctx.moveTo(p.x - p.r * .7, p.y - p.r * .7); ctx.lineTo(p.x + p.r * .7, p.y + p.r * .7)
    ctx.moveTo(p.x + p.r * .7, p.y - p.r * .7); ctx.lineTo(p.x - p.r * .7, p.y + p.r * .7)
    ctx.stroke()
  } else {
    const isGeo = p.zone === ZONE.GEO
    // 수정 1: 지권 입자 크기(dr)를 0에서 1.0으로 키워 수권 입자보다 오히려 살짝 크거나 비슷하게 만듦
    const dr = isGeo ? 1.0 : 0.8
    const g = ctx.createRadialGradient(p.x - (p.r+dr) * .35, p.y - (p.r+dr) * .35, 0, p.x, p.y, p.r + dr)
    
    // 수정 2: 갈색 계열에서 산/지하 배경과 눈에 띄게 완벽히 대비되는 '형광 청록색(Cyan/Mint)'으로 변경
    g.addColorStop(0, isGeo ? '#a7ffeb' : '#a8e4ff')
    g.addColorStop(0.5, isGeo ? '#1de9b6' : '#4db8f0')
    g.addColorStop(1, isGeo ? '#00bfa5' : '#1a78c0')
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + dr, 0, Math.PI * 2); ctx.fill()
    
    // 하이라이트 스팟
    ctx.globalAlpha *= 0.65
    ctx.fillStyle = isGeo ? '#ffffff' : '#d0f0ff'
    ctx.beginPath(); ctx.arc(p.x - (p.r+dr)*0.28, p.y - (p.r+dr)*0.28, (p.r+dr)*0.32, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

// ── 순환 흐름 화살표 (텍스트 및 가시성 극대화) ──────────────────────────────────
export function drawFluxArrows(
  ctx: CanvasRenderingContext2D,
  W: number,
  zones: Zones,
  controls: Controls,
  simSpeed: number,
  terrain: TerrainGeometry,
) {
  const er = getEvapRate(controls, simSpeed)
  const pr = getPrecipRate(controls, simSpeed)
  const ir = getInfilRate(controls, simSpeed) // 💡 침투량 계산 추가

  // 1. 증발 화살표 (바다 -> 하늘)
  if (er > .0003) {
    drawArrow(ctx,
      W * 0.72, terrain.seaLevel - 4,
      W * 0.72, zones.atmo.y + zones.atmo.h * 0.35, 
      `rgba(255,180,50,${Math.min(0.95, er * 400 + 0.3)})`, '증발 (Evaporation)')
  }
  
  // 2. 강수 화살표 (하늘 -> 산 중턱)
  if (pr > .001) {
    drawArrow(ctx,
      W * 0.30, zones.atmo.y + zones.atmo.h * 0.45,
      W * 0.30, terrain.seaLevel - 30,
      `rgba(100,220,255,${Math.min(0.95, pr * 300 + 0.3)})`, '강수 (Precipitation)')
  }
  
  // 3. 지표 유출 화살표 (해안가 -> 바다)
  const rr = controls.human * 0.004 + 0.2
  if (rr > 0.25 && er > 0.0002) {
    drawCurved(ctx,
      terrain.shoreTopX * 0.65, terrain.seaLevel - 20,
      terrain.shoreTopX + 20,   terrain.seaLevel + 10,
      `rgba(100,255,150,${Math.min(0.90, rr * 0.3 + 0.3)})`, '지표 유출 (Runoff)')
  }

  // 4. 💡 새로운 침투 화살표 (산 표면 -> 깊은 지하)
  if (ir > .0001) {
    drawArrow(ctx,
      W * 0.45, terrain.seaLevel - 5,
      W * 0.45, zones.geo.y + 35, // 땅속 깊은 곳으로 향함
      `rgba(0,210,160,${Math.min(0.90, ir * 1000 + 0.3)})`, '침투 (Infiltration)')
  }
}

function drawArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, label: string) {
  const dx = x2-x1, dy = y2-y1, len = Math.hypot(dx,dy), ux = dx/len, uy = dy/len
  const hl = 14 // 💡 화살촉 크기 확대 (기존 8 -> 14)
  ctx.save()
  
  // 💡 선 굵기 및 점선 간격 확대
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 4; ctx.setLineDash([8, 6])
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2-ux*hl, y2-uy*hl); ctx.stroke(); ctx.setLineDash([])
  
  // 화살촉 그리기
  ctx.beginPath(); ctx.moveTo(x2,y2)
  const a = Math.atan2(dy,dx)
  ctx.lineTo(x2-hl*Math.cos(a-.6), y2-hl*Math.sin(a-.6))
  ctx.lineTo(x2-hl*Math.cos(a+.6), y2-hl*Math.sin(a+.6))
  ctx.closePath(); ctx.fill()
  
  // 💡 텍스트 가독성 극대화 (크기, 굵기, 그림자 추가)
  ctx.font = 'bold 15px "Space Mono", sans-serif'; 
  ctx.textAlign = 'center'
  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)'
  ctx.shadowBlur = 5
  ctx.fillText(label, (x1+x2)/2+(uy>0?-55:55), (y1+y2)/2); 
  ctx.restore()
}

function drawCurved(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, label: string) {
  const cpX = (x1+x2)/2, cpY = Math.min(y1,y2) - 30
  const hl = 14 // 💡 화살촉 크기 확대
  ctx.save()
  
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.setLineDash([8, 6])
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.quadraticCurveTo(cpX,cpY,x2,y2); ctx.stroke(); ctx.setLineDash([])
  
  const dx = x2-cpX, dy = y2-cpY, a = Math.atan2(dy,dx)
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x2,y2)
  ctx.lineTo(x2-hl*Math.cos(a-.6), y2-hl*Math.sin(a-.6))
  ctx.lineTo(x2-hl*Math.cos(a+.6), y2-hl*Math.sin(a+.6))
  ctx.closePath(); ctx.fill()
  
  ctx.font = 'bold 15px "Space Mono", sans-serif'; 
  ctx.textAlign = 'center'
  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)'
  ctx.shadowBlur = 5
  ctx.fillText(label, cpX, cpY-12); 
  ctx.restore()
}