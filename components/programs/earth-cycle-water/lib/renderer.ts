import { Particle, Zones, Controls, STATE, ZONE, getEvapRate, getPrecipRate } from './simulation'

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

  // ── 산 위치: 더 왼쪽 + 더 아래 ─────────────────────────────────────────────
  // peakX를 0.14로 당겨서 산을 왼쪽으로, peakY를 더 아래로
  const peakX       = W * 0.14
  const peakY       = zones.atmo.y + zones.atmo.h * 0.35   // 더 아래 (0.16 → 0.35)
  const snowLineY   = peakY + (seaLevel - peakY) * 0.30

  // ── 대각선 해안선: 지표면(shoreTop)과 지권 경계(shoreBottom) ──────────────
  // 지표면에서 shoreTop, 지권 상단에서 shoreBottom — 사선으로 연결
  const shoreTopX    = W * SHORE_X_RATIO       // 지표 해안선 x
  const shoreBottomX = W * (SHORE_X_RATIO + 0.22)  // 지권 경계 해안 x (산 기울기에 맞춤)

  const N = Math.ceil(W) + 1
  const surfaceY = new Float32Array(N)

  for (let x = 0; x < N; x++) {
    const t = x / W

    if (t <= SHORE_X_RATIO) {
      // ── 왼쪽 산지 영역 ────────────────────────────────────────────────────
      // 주봉 (narrow Gaussian, 왼쪽에 집중)
      const dx   = (x - peakX) / (W * 0.16)
      const mtn  = Math.exp(-dx * dx * 1.6) * (seaLevel - peakY)

      // 오른쪽 능선 (주봉보다 낮음)
      const dx2  = (x - W * 0.34) / (W * 0.10)
      const ridge = Math.exp(-dx2 * dx2 * 2.5) * (seaLevel - peakY) * 0.48

      // 왼쪽 소구릉은 제거 (왼쪽 꼬리 없애기)
      // 대신 x < peakX 쪽은 가파르게 떨어지도록 Gaussian이 자연스럽게 처리

      surfaceY[x] = Math.max(peakY, seaLevel - mtn - ridge)

    } else {
      // ── 오른쪽: 해수면 (바다) ────────────────────────────────────────────
      surfaceY[x] = seaLevel
    }
  }

  return {
    surfaceY,
    mountainPeakX: peakX,
    mountainPeakY: peakY,
    seaLevel,
    undergroundY: geoTop,
    snowLineY,
    shoreTopX,
    shoreBottomX,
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
) {
  ctx.clearRect(0, 0, W, H)
  drawSky(ctx, W, zones, temp)
  drawUnderground(ctx, W, H, zones, terrain)
  drawTerrain(ctx, W, H, zones, terrain)
  drawOcean(ctx, W, H, zones, terrain, simTime)
  drawSnowCap(ctx, terrain, temp)
  drawVegetation(ctx, W, terrain)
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

  // 지권 상단 경계선 (울퉁불퉁)
  ctx.save(); ctx.strokeStyle = 'rgba(160,110,60,0.35)'; ctx.lineWidth = 1.5
  ctx.beginPath()
  for (let x = 0; x <= W; x += 4) {
    const j = Math.sin(x * 0.062) * 2 + Math.cos(x * 0.031) * 1.3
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

  // ── 바다 폴리곤: 대각선 해안선 기준으로 오른쪽 전체 ──────────────────────
  // 꼭짓점: shoreTop(지표) → 우상단 → 우하단(undergroundY) → shoreBottom(지권)
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(shoreTopX, seaLevel)
  ctx.lineTo(W, seaLevel)
  ctx.lineTo(W, undergroundY)
  ctx.lineTo(shoreBottomX, undergroundY)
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

  // 바다-지권 경계 점선
  ctx.save()
  ctx.strokeStyle = 'rgba(38,88,155,0.35)'; ctx.lineWidth = 1; ctx.setLineDash([5, 10])
  ctx.beginPath(); ctx.moveTo(shoreBottomX, undergroundY); ctx.lineTo(W, undergroundY)
  ctx.stroke(); ctx.setLineDash([]); ctx.restore()
}

// ── 빙하 (가장자리 페이드 아웃) ──────────────────────────────────────────────
function drawSnowCap(ctx: CanvasRenderingContext2D, terrain: TerrainGeometry, temp: number) {
  const { surfaceY, snowLineY, mountainPeakY } = terrain
  const N = surfaceY.length

  // 온도에 따른 전체 불투명도 (5°C 이하부터 시작, -5°C에 완전히 덮임)
  const snowAlpha = Math.max(0, Math.min(1, (-temp + 5) / 10))
  if (snowAlpha < 0.01) return

  // 눈이 쌓이는 픽셀 수집
  const pts: { x: number; y: number }[] = []
  for (let x = 0; x < N; x++) {
    if (surfaceY[x] <= snowLineY) pts.push({ x, y: surfaceY[x] })
  }
  if (pts.length < 4) return

  const leftX  = pts[0].x
  const rightX = pts[pts.length - 1].x
  const fadeWidth = (rightX - leftX) * 0.30   // 양쪽 30% 구간에서 페이드

  // ── 빙하 본체: clipping path로 정확하게 ─────────────────────────────────
  ctx.save()

  // 클리핑 경로 (눈 영역 윤곽)
  ctx.beginPath()
  ctx.moveTo(leftX, snowLineY + 8)
  pts.forEach(p => ctx.lineTo(p.x, p.y))
  ctx.lineTo(rightX, snowLineY + 8)
  ctx.closePath()
  ctx.clip()

  // 수직 그라데이션: 정상(흰색) → 눈선 경계(투명)
  const snowVG = ctx.createLinearGradient(0, mountainPeakY, 0, snowLineY + 8)
  snowVG.addColorStop(0,    `rgba(255,255,255,${snowAlpha * 0.95})`)
  snowVG.addColorStop(0.40, `rgba(235,247,255,${snowAlpha * 0.85})`)
  snowVG.addColorStop(0.72, `rgba(210,235,255,${snowAlpha * 0.55})`)
  snowVG.addColorStop(0.88, `rgba(195,225,255,${snowAlpha * 0.25})`)
  snowVG.addColorStop(1,    `rgba(185,218,255,0)`)

  // 클리핑 영역 전체를 수직 그라데이션으로 채움
  ctx.fillStyle = snowVG
  ctx.fillRect(leftX, mountainPeakY, rightX - leftX, snowLineY + 10 - mountainPeakY)

  ctx.restore()

  // ── 수평 페이드: 양쪽 가장자리를 투명하게 ──────────────────────────────
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(leftX, snowLineY + 8)
  pts.forEach(p => ctx.lineTo(p.x, p.y))
  ctx.lineTo(rightX, snowLineY + 8)
  ctx.closePath()
  ctx.clip()

  // 왼쪽 가장자리 페이드 (산 왼쪽 경사면)
  if (fadeWidth > 4) {
    const lgLeft = ctx.createLinearGradient(leftX, 0, leftX + fadeWidth, 0)
    lgLeft.addColorStop(0, `rgba(255,255,255,${snowAlpha * 0.90})`)
    lgLeft.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = lgLeft
    ctx.fillRect(leftX, mountainPeakY, fadeWidth, snowLineY + 10 - mountainPeakY)

    // 오른쪽 가장자리 페이드
    const lgRight = ctx.createLinearGradient(rightX - fadeWidth, 0, rightX, 0)
    lgRight.addColorStop(0, 'rgba(255,255,255,0)')
    lgRight.addColorStop(1, `rgba(255,255,255,${snowAlpha * 0.90})`)
    ctx.fillStyle = lgRight
    ctx.fillRect(rightX - fadeWidth, mountainPeakY, fadeWidth, snowLineY + 10 - mountainPeakY)
  }

  ctx.restore()

  // ── 빙하 테두리: 얇고 부드러운 선 ──────────────────────────────────────
  ctx.save()
  ctx.globalAlpha = snowAlpha * 0.28
  ctx.strokeStyle = '#d8eefc'; ctx.lineWidth = 1.2
  ctx.beginPath()
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y))
  ctx.stroke()
  ctx.restore()
}

// ── 식생 (나무 실루엣) ───────────────────────────────────────────────────────
function drawVegetation(ctx: CanvasRenderingContext2D, W: number, terrain: TerrainGeometry) {
  const { surfaceY, snowLineY, seaLevel, shoreTopX, mountainPeakX } = terrain
  const N = surfaceY.length
  // 나무선: 설선 아래 40% ~ 해수면 근처
  const treeLine = snowLineY + (seaLevel - snowLineY) * 0.38

  ctx.save(); ctx.globalAlpha = 0.50
  for (let x = 4; x < shoreTopX - 8; x += 16) {
    const xi = Math.min(Math.round(x), N - 1)
    const sy = surfaceY[xi]
    if (sy > seaLevel - 6 || sy < treeLine) continue
    const tH = 9 + ((x * 37 + 13) % 8)
    const tW = tH * 0.43
    const jx = ((x * 17) % 7) - 3

    // 정상 쪽 나무는 더 어둠
    const distPeak = Math.abs(x - mountainPeakX) / (W * 0.3)
    ctx.fillStyle = distPeak < 0.4 ? '#253f18' : '#345220'

    ctx.beginPath()
    ctx.moveTo(x + jx, sy)
    ctx.lineTo(x + jx - tW, sy + tH)
    ctx.lineTo(x + jx + tW, sy + tH)
    ctx.closePath(); ctx.fill()

    if (tH > 11) {
      ctx.beginPath()
      ctx.moveTo(x + jx, sy - tH * 0.32)
      ctx.lineTo(x + jx - tW * 0.65, sy + tH * 0.32)
      ctx.lineTo(x + jx + tW * 0.65, sy + tH * 0.32)
      ctx.closePath(); ctx.fill()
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
    // 반경을 1px 키우고 하이라이트를 더 밝게
    const dr = isGeo ? 0 : 0.8
    const g = ctx.createRadialGradient(p.x - (p.r+dr) * .35, p.y - (p.r+dr) * .35, 0, p.x, p.y, p.r + dr)
    g.addColorStop(0, isGeo ? '#deb882' : '#a8e4ff')
    g.addColorStop(0.5, isGeo ? '#c49a6c' : '#4db8f0')
    g.addColorStop(1, isGeo ? '#7a5535' : '#1a78c0')
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + dr, 0, Math.PI * 2); ctx.fill()
    // 하이라이트 스팟
    ctx.globalAlpha *= 0.65
    ctx.fillStyle = isGeo ? '#f0d090' : '#d0f0ff'
    ctx.beginPath(); ctx.arc(p.x - (p.r+dr)*0.28, p.y - (p.r+dr)*0.28, (p.r+dr)*0.32, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

// ── 순환 흐름 화살표 ─────────────────────────────────────────────────────────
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

  if (er > .0003) {
    drawArrow(ctx,
      W * 0.72, terrain.seaLevel - 4,
      W * 0.72, zones.atmo.y + zones.atmo.h * 0.48,
      `rgba(255,160,64,${Math.min(.62, er * 310)})`, '증발')
  }
  if (pr > .001) {
    drawArrow(ctx,
      W * 0.30, zones.atmo.y + zones.atmo.h * 0.58,
      W * 0.30, terrain.seaLevel - 24,
      `rgba(126,200,227,${Math.min(.62, pr * 255)})`, '강수')
  }
  const rr = controls.human * 0.004 + 0.2
  if (rr > 0.25 && er > 0.0002) {
    drawCurved(ctx,
      terrain.shoreTopX * 0.72, terrain.seaLevel - 14,
      terrain.shoreTopX,        terrain.seaLevel - 3,
      `rgba(76,175,138,${Math.min(.40, rr * 0.23)})`, '유출')
  }
}

function drawArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, label: string) {
  const dx = x2-x1, dy = y2-y1, len = Math.hypot(dx,dy), ux = dx/len, uy = dy/len, hl = 8
  ctx.save()
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1.5; ctx.setLineDash([4,5])
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2-ux*hl, y2-uy*hl); ctx.stroke(); ctx.setLineDash([])
  ctx.beginPath(); ctx.moveTo(x2,y2)
  const a = Math.atan2(dy,dx)
  ctx.lineTo(x2-hl*Math.cos(a-.5), y2-hl*Math.sin(a-.5))
  ctx.lineTo(x2-hl*Math.cos(a+.5), y2-hl*Math.sin(a+.5))
  ctx.closePath(); ctx.fill()
  ctx.font = '9px "Space Mono",monospace'; ctx.fillStyle = color; ctx.textAlign = 'center'
  ctx.fillText(label, (x1+x2)/2+(uy>0?-20:20), (y1+y2)/2); ctx.restore()
}

function drawCurved(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, label: string) {
  const cpX = (x1+x2)/2, cpY = Math.min(y1,y2) - 12
  ctx.save()
  ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.setLineDash([4,5])
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.quadraticCurveTo(cpX,cpY,x2,y2); ctx.stroke(); ctx.setLineDash([])
  const dx = x2-cpX, dy = y2-cpY, a = Math.atan2(dy,dx), hl = 7
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x2,y2)
  ctx.lineTo(x2-hl*Math.cos(a-.5), y2-hl*Math.sin(a-.5))
  ctx.lineTo(x2-hl*Math.cos(a+.5), y2-hl*Math.sin(a+.5))
  ctx.closePath(); ctx.fill()
  ctx.font = '9px "Space Mono",monospace'; ctx.fillStyle = color; ctx.textAlign = 'center'
  ctx.fillText(label, cpX, cpY-5); ctx.restore()
}
