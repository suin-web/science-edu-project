'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import {
  Particle, Controls, FluxCounters, Zones,
  STATE, ZONE,
  computeZones, makeParticle, updateParticle,
  getEvapRate, getPrecipRate,
} from './lib/simulation'
import { drawBackground, drawClouds, drawParticle, drawFluxArrows, buildTerrainGeometry, TerrainGeometry } from './lib/renderer'
import { MISSIONS, Mission, SimState, MissionQuiz } from './lib/missions'
import MissionHUD from './components/MissionHUD'
import MissionSelect from './components/MissionSelect'
import { MissionComplete, MissionFail, MissionQuizOverlay } from './components/MissionOverlays'
import RightPanel from './components/RightPanel'

const PARTICLE_COUNT = 160

/* ── Types ─────────────────────────────────────── */
interface Stats {
  atmoPct: number; hydroPct: number; geoPct: number
  flux: { evap: number; prec: number; runoff: number; infil: number }
  iceCount: number; simDay: number
}

interface MissionRuntime {
  mission: Mission
  startTime: number           // simTime when started
  sustainTimers: Record<string, number>
  condMet: Record<string, boolean>
  triggeredQuizIds: Set<string>  // 이미 발동된 퀴즈 ID
}

interface CompletionResult {
  stars: number; score: number; elapsed: number; metCount: number
}

type ModalState =
  | { type: 'none' }
  | { type: 'select' }
  | { type: 'complete'; result: CompletionResult; mission: Mission }
  | { type: 'fail';    result: CompletionResult; mission: Mission }
  | { type: 'quiz'; quiz: MissionQuiz; missionId: string }

/* ── Component ─────────────────────────────────── */
export default function EarthSystemSimulator() {
  const canvasRef     = useRef<HTMLCanvasElement>(null)
  const wrapRef       = useRef<HTMLDivElement>(null)
  const tooltipRef    = useRef<HTMLDivElement>(null)
  const rafRef        = useRef<number>(0)
  const lastTimeRef   = useRef<number>(0)
  const terrainRef    = useRef<TerrainGeometry | null>(null)

  // Mutable sim refs (not triggering re-renders)
  const simRef = useRef({
    particles:    [] as Particle[],
    W: 0, H: 0,
    zones:        {} as Zones,
    simTime:      0,
    paused:       false,
    simSpeed:     1,
    controls:     { temp: 20, humid: 50, veg: 50, human: 0 } as Controls,
    fluxCounters: { evap: 0, prec: 0, runoff: 0, infil: 0 } as FluxCounters,
    fluxDisplay:  { evap: 0, prec: 0, runoff: 0, infil: 0 } as FluxCounters,
    lastFluxUpdate: 0,
    missionRT:    null as MissionRuntime | null,
    missionCheckTimer: 0,
    lastTempChk:  20,
    lastHumanChk: 0,
  })

  // React state (triggers re-renders for UI)
  const [stats, setStats]           = useState<Stats>({ atmoPct: 0, hydroPct: 70, geoPct: 20, flux: { evap: 0, prec: 0, runoff: 0, infil: 0 }, iceCount: 0, simDay: 0 })
  const [controls, setControls]     = useState<Controls>({ temp: 20, humid: 50, veg: 50, human: 0 })
  const [paused, setPaused]         = useState(false)
  const [simSpeed, setSimSpeed]     = useState(1)
  const [modal, setModal]           = useState<ModalState>({ type: 'none' })
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set())
  const [starMap, setStarMap]       = useState<Record<string, number>>({})
  const [totalScore, setTotalScore] = useState(0)
  const [events, setEvents]         = useState<{ type: string; msg: string; day: number }[]>([])

  // HUD state (updated from animation loop via ref tricks)
  const [hudData, setHudData]       = useState<{
    conditionStates: { id: string; met: boolean; sustainPct?: number }[]
    progress: number
    remainingSeconds: number
    activeMission: Mission | null
  }>({ conditionStates: [], progress: 0, remainingSeconds: 0, activeMission: null })

  /* ── Helpers ── */
  const addEvent = useCallback((type: string, msg: string) => {
    const day = Math.floor(simRef.current.simTime / 60)
    setEvents(prev => {
      const next = [{ type, msg, day }, ...prev]
      return next.slice(0, 10)
    })
  }, [])

  /* ── Init / resize ── */
  const initParticles = useCallback(() => {
    const s = simRef.current
    s.particles = Array.from({ length: PARTICLE_COUNT }, () => makeParticle(s.W, s.zones))
  }, [])

  const resize = useCallback(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const rect = wrap.getBoundingClientRect()
    const W = rect.width, H = rect.height
    simRef.current.W = W
    simRef.current.H = H
    simRef.current.zones = computeZones(W, H)
    canvas.width  = W * devicePixelRatio
    canvas.height = H * devicePixelRatio
    canvas.style.width  = W + 'px'
    canvas.style.height = H + 'px'
    const ctx = canvas.getContext('2d')
    if (ctx) ctx.scale(devicePixelRatio, devicePixelRatio)
    // Rebuild terrain geometry whenever canvas resizes
    terrainRef.current = buildTerrainGeometry(W, H, simRef.current.zones)
  }, [])

  /* ── Mission logic ── */
  const getCurrentSimState = useCallback((): SimState => {
    const s = simRef.current
    const total  = s.particles.length || 1
    const atmoC  = s.particles.filter(p => p.zone === ZONE.ATMO).length
    const hydroC = s.particles.filter(p => p.zone === ZONE.HYDRO).length
    const geoC   = s.particles.filter(p => p.zone === ZONE.GEO).length
    const iceC   = s.particles.filter(p => p.state === STATE.ICE).length
    return {
      temp:       s.controls.temp,
      humid:      s.controls.humid,
      veg:        s.controls.veg,
      human:      s.controls.human,
      atmoPct:    Math.round(atmoC  / total * 100),
      hydroPct:   Math.round(hydroC / total * 100),
      geoPct:     Math.round(geoC   / total * 100),
      iceCount:   iceC,
      evapRate:   s.fluxDisplay.evap,
      precRate:   s.fluxDisplay.prec,
      runoffRate: s.fluxDisplay.runoff,
      infiltRate: s.fluxDisplay.infil,
    }
  }, [])

  const completeMission = useCallback((rt: MissionRuntime, elapsed: number) => {
    const m = rt.mission
    let stars = 1
    if (m.starCriteria.three(elapsed)) stars = 3
    else if (m.starCriteria.two(elapsed)) stars = 2

    const timeBonus = Math.max(0, m.timeLimit - elapsed)
    const score = m.reward + Math.round(timeBonus * 2) + (stars - 1) * 50

    setStarMap(prev => ({ ...prev, [m.id]: Math.max(prev[m.id] ?? 0, stars) }))
    setCompletedIds(prev => new Set([...prev, m.id]))
    setTotalScore(prev => prev + score)
    setModal({ type: 'complete', result: { stars, score, elapsed, metCount: m.conditions.length }, mission: m })
    simRef.current.missionRT = null
    addEvent('mission', `✅ 미션 완료: "${m.title}"`)
  }, [addEvent])

  const failMission = useCallback((rt: MissionRuntime, metCount: number) => {
    setModal({ type: 'fail', result: { stars: 0, score: 0, elapsed: rt.mission.timeLimit, metCount }, mission: rt.mission })
    simRef.current.missionRT = null
    addEvent('warn', `❌ 미션 실패: "${rt.mission.title}"`)
  }, [addEvent])

  /* ── Animation loop ── */
  const loop = useCallback((ts: number) => {
    rafRef.current = requestAnimationFrame(loop)
    const s = simRef.current
    if (s.paused) return

    const raw = ts - lastTimeRef.current
    lastTimeRef.current = ts
    const dt = Math.min(raw / 16.67, 3) * s.simSpeed
    s.simTime += dt

    const canvas = canvasRef.current
    if (!canvas || !s.W || !s.H) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, s.W, s.H)
    const terrain = terrainRef.current
    if (terrain) {
      drawBackground(ctx, s.W, s.H, s.zones, s.simTime, terrain, s.controls.temp)
    }
    drawClouds(ctx, s.particles)
    for (const p of s.particles) updateParticle(p, dt, s.W, s.zones, s.controls, s.simSpeed, s.fluxCounters)
    for (const p of s.particles) drawParticle(ctx, p)
    if (terrain) drawFluxArrows(ctx, s.W, s.zones, s.controls, s.simSpeed, terrain)

    // Stats update (~4 frames)
    if (Math.floor(s.simTime) % 4 === 0) {
      const total  = s.particles.length
      const atmoC  = s.particles.filter(p => p.zone === ZONE.ATMO).length
      const hydroC = s.particles.filter(p => p.zone === ZONE.HYDRO).length
      const geoC   = s.particles.filter(p => p.zone === ZONE.GEO).length
      const iceC   = s.particles.filter(p => p.state === STATE.ICE).length

      if (s.simTime - s.lastFluxUpdate >= 30) {
        const d = (s.simTime - s.lastFluxUpdate) / 60
        s.fluxDisplay = {
          evap:   Math.round(s.fluxCounters.evap   / d),
          prec:   Math.round(s.fluxCounters.prec   / d),
          runoff: Math.round(s.fluxCounters.runoff / d),
          infil:  Math.round(s.fluxCounters.infil  / d),
        }
        s.fluxCounters = { evap: 0, prec: 0, runoff: 0, infil: 0 }
        s.lastFluxUpdate = s.simTime
      }

      setStats({
        atmoPct:  Math.round(atmoC  / total * 100),
        hydroPct: Math.round(hydroC / total * 100),
        geoPct:   Math.round(geoC   / total * 100),
        flux:     { ...s.fluxDisplay },
        iceCount: iceC,
        simDay:   Math.floor(s.simTime / 60),
      })
    }

    // Scenario events (~2s)
    if (Math.floor(s.simTime) % 120 === 0) {
      if (Math.abs(s.controls.temp - s.lastTempChk) > 8) {
        if (s.controls.temp < 0) addEvent('freeze', '온도 급강하: 강수가 눈으로 바뀌고 있어요')
        else if (s.controls.temp > 35) addEvent('evap', '고온: 증발량이 급격히 증가하고 있어요')
        else addEvent('melt', '온도 상승: 빙하가 녹아 수권으로 유입돼요')
        s.lastTempChk = s.controls.temp
      }
      if (s.controls.human - s.lastHumanChk > 20) {
        addEvent('warn', '도시화 증가: 지표 침투율이 감소하고 있어요')
        s.lastHumanChk = s.controls.human
      }
    }

    // Mission check (~0.5s)
    s.missionCheckTimer += dt
    if (s.missionCheckTimer >= 30) {
      const rt = s.missionRT
      if (rt) {
        const elapsed = (s.simTime - rt.startTime) / 60
        const state   = getCurrentSimState()
        let metCount  = 0

        const conditionStates = rt.mission.conditions.map(c => {
          const raw = c.check(state)
          if (c.sustain) {
            if (raw) rt.sustainTimers[c.id] = (rt.sustainTimers[c.id] ?? 0) + s.missionCheckTimer / 60
            else     rt.sustainTimers[c.id] = Math.max(0, (rt.sustainTimers[c.id] ?? 0) - s.missionCheckTimer / 120)
            c._met = (rt.sustainTimers[c.id] ?? 0) >= c.sustain
          } else {
            c._met = raw
          }
          if (c._met) metCount++
          return {
            id: c.id,
            met: c._met ?? false,
            sustainPct: c.sustain
              ? Math.round(Math.min(1, (rt.sustainTimers[c.id] ?? 0) / c.sustain) * 100)
              : undefined,
          }
        })

        const progress = Math.round(metCount / rt.mission.conditions.length * 100)
        const remaining = rt.mission.timeLimit - elapsed

        setHudData({ conditionStates, progress, remainingSeconds: remaining, activeMission: rt.mission })

        // 퀴즈 트리거: quiz.triggerConditionId가 처음 달성될 때 발동
        if (rt.mission.quiz) {
          const qId = rt.mission.quiz.triggerConditionId
          const triggerCond = rt.mission.conditions.find(c => c.id === qId)
          if (triggerCond?._met && !rt.triggeredQuizIds.has(rt.mission.quiz.id)) {
            rt.triggeredQuizIds.add(rt.mission.quiz.id)
            setModal({ type: 'quiz', quiz: rt.mission.quiz, missionId: rt.mission.id })
            simRef.current.paused = true
          }
        }

        if (metCount === rt.mission.conditions.length) {
          completeMission(rt, elapsed)
        } else if (elapsed >= rt.mission.timeLimit) {
          failMission(rt, metCount)
        }
      }
      s.missionCheckTimer = 0
    }
  }, [addEvent, getCurrentSimState, completeMission, failMission])

  /* ── Tooltip ── */
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const s = simRef.current
    const canvas = canvasRef.current
    const tip    = tooltipRef.current
    if (!canvas || !tip) return
    const rect = canvas.getBoundingClientRect()
    const mx = e.clientX - rect.left, my = e.clientY - rect.top
    let closest: Particle | null = null, minD = 14
    for (const p of s.particles) {
      const d = Math.hypot(p.x - mx, p.y - my)
      if (d < minD) { minD = d; closest = p }
    }
    if (closest) {
      const sk: Record<string, string> = { vapor: '수증기', liquid: '액체', ice: '얼음' }
      const zk: Record<string, string> = { atmo: '기권', hydro: '수권', geo: '지권' }
      tip.innerHTML = `<b>${sk[closest.state]}</b><br>${zk[closest.zone]}<br>속도: ${Math.hypot(closest.vx, closest.vy).toFixed(2)}`
      tip.style.display = 'block'
      tip.style.left = (mx + 14) + 'px'
      tip.style.top  = (my - 8)  + 'px'
    } else {
      tip.style.display = 'none'
    }
  }, [])

  /* ── Control handlers ── */
  const handleControl = useCallback((key: keyof Controls, val: number) => {
    simRef.current.controls[key] = val
    setControls(prev => ({ ...prev, [key]: val }))
  }, [])

  const handleSpeed = useCallback((s: number) => {
    simRef.current.simSpeed = s
    setSimSpeed(s)
  }, [])

  const handlePause = useCallback(() => {
    simRef.current.paused = !simRef.current.paused
    setPaused(p => !p)
  }, [])

  const handleReset = useCallback(() => {
    const s = simRef.current
    s.simTime = 0; s.fluxCounters = { evap: 0, prec: 0, runoff: 0, infil: 0 }
    s.fluxDisplay = { evap: 0, prec: 0, runoff: 0, infil: 0 }; s.lastFluxUpdate = 0
    s.controls = { temp: 20, humid: 50, veg: 50, human: 0 }
    s.missionRT = null
    setControls({ temp: 20, humid: 50, veg: 50, human: 0 })
    setModal({ type: 'none' })
    setHudData({ conditionStates: [], progress: 0, remainingSeconds: 0, activeMission: null })
    initParticles()
    setEvents([])
    addEvent('evap', '시뮬레이션이 초기화됐어요')
  }, [initParticles, addEvent])

  /* ── Mission actions ── */
  const startMission = useCallback((mission: Mission) => {
    const s = simRef.current
    // Deep copy conditions to reset _met flags
    const mCopy: Mission = {
      ...mission,
      conditions: mission.conditions.map(c => ({ ...c, _met: false })),
    }
    s.missionRT = {
      mission: mCopy,
      startTime: s.simTime,
      sustainTimers: {},
      condMet: {},
      triggeredQuizIds: new Set(),
    }
    mCopy.conditions.forEach(c => { s.missionRT!.sustainTimers[c.id] = 0 })
    setModal({ type: 'none' })
    setHudData({
      conditionStates: mCopy.conditions.map(c => ({ id: c.id, met: false })),
      progress: 0,
      remainingSeconds: mCopy.timeLimit,
      activeMission: mCopy,
    })
    addEvent('mission', `미션 시작: "${mission.title}"`)
  }, [addEvent])

  const handleSelectMission = useCallback((mission: Mission) => {
    // Reset sim state for fresh start
    const s = simRef.current
    s.simTime = 0; s.fluxCounters = { evap: 0, prec: 0, runoff: 0, infil: 0 }
    s.fluxDisplay = { evap: 0, prec: 0, runoff: 0, infil: 0 }; s.lastFluxUpdate = 0
    initParticles()
    startMission(mission)
  }, [initParticles, startMission])

  const handleNextMission = useCallback(() => {
    const current = (modal as { mission: Mission }).mission
    const idx = MISSIONS.findIndex(m => m.id === current.id)
    const next = MISSIONS[idx + 1]
    if (next) { setModal({ type: 'select' }) }
    else { setModal({ type: 'none' }); addEvent('mission', '🏆 모든 미션 완료!') }
  }, [modal, addEvent])

  const handleRetry = useCallback(() => {
    const current = (modal as { mission: Mission }).mission
    handleSelectMission(current)
  }, [modal, handleSelectMission])

  /* ── Boot ── */
  useEffect(() => {
    resize()
    initParticles()
    rafRef.current = requestAnimationFrame(loop)
    addEvent('mission', '상단 [미션] 버튼으로 학습 미션을 시작해보세요!')
    addEvent('evap', '시뮬레이션 시작! 슬라이더를 조작해보세요')

    const handleResize = () => resize()
    window.addEventListener('resize', handleResize)
    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', handleResize)
    }
  }, [resize, initParticles, loop, addEvent])

  /* ── Zone label positions ── */
  const zones = simRef.current.zones
  // 기권: 하늘 상단
  const atmoLabelTop  = zones.atmo  ? zones.atmo.y  + 12 : 12
  // 수권: 해수면 바로 아래 (오른쪽 바다 구역)
  const hydroLabelTop = zones.hydro ? zones.hydro.y + 22 : 230
  // 지권: 얇아진 지하층 중간
  const geoLabelTop   = zones.geo   ? zones.geo.y   + 10 : 510

  const activeMissionForBadge = simRef.current.missionRT?.mission ?? null

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '1fr 300px',
      gridTemplateRows: '48px 1fr 180px',
      height: '100vh', minHeight: 680,
      background: '#070d18', color: '#e8f4ff',
      fontFamily: '"Noto Sans KR", sans-serif',
      overflow: 'hidden',
    }}>

      {/* ── HEADER ── */}
      <header style={{
        gridColumn: '1 / -1',
        display: 'flex', alignItems: 'center', gap: 14,
        padding: '0 18px',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        background: 'rgba(10,22,40,0.97)', zIndex: 30,
      }}>
        <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#4caf8a', boxShadow: '0 0 6px #4caf8a', animation: 'pdot 2s ease-in-out infinite' }} />
        <h1 style={{ fontSize: 13, fontWeight: 500, letterSpacing: '0.04em', color: '#4fc3f7', margin: 0 }}>
          지구시스템 순환 시뮬레이터
        </h1>

        {/* Mission badge */}
        <button
          onClick={() => setModal({ type: 'select' })}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'rgba(255,213,79,0.1)', border: '1px solid rgba(255,213,79,0.25)',
            borderRadius: 4, padding: '3px 10px', cursor: 'pointer',
            transition: 'background 0.2s', color: 'inherit',
          }}
        >
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#ffd54f', animation: 'pdot 1.5s ease-in-out infinite' }} />
          <span style={{ fontSize: 11, color: '#ffd54f', fontWeight: 500 }}>
            {activeMissionForBadge ? activeMissionForBadge.title : '미션 선택'}
          </span>
        </button>

        <div style={{ display: 'flex', gap: 16, marginLeft: 'auto' }}>
          {[
            { label: '시간', value: `${stats.simDay}일` },
            { label: '입자', value: `${PARTICLE_COUNT}` },
            { label: '점수', value: `${totalScore}`, highlight: true },
          ].map(({ label, value, highlight }) => (
            <span key={label} style={{ fontFamily: '"Space Mono", monospace', fontSize: 10, color: 'rgba(232,244,255,0.45)' }}>
              {label}: <span style={{ color: highlight ? '#ffd54f' : '#e8f4ff' }}>{value}</span>
            </span>
          ))}
        </div>
      </header>

      {/* ── CANVAS ── */}
      <div ref={wrapRef} style={{ position: 'relative', overflow: 'hidden', background: '#0a1628' }}>
        <canvas
          ref={canvasRef}
          style={{ display: 'block', width: '100%', height: '100%' }}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => { if (tooltipRef.current) tooltipRef.current.style.display = 'none' }}
        />

        {/* Zone labels */}
        {([
          { top: atmoLabelTop,  left: 14,      label: '기권 (대기권)',  color: '#7ec8e3', bg: 'rgba(126,200,227,0.08)', border: 'rgba(126,200,227,0.18)' },
          { top: hydroLabelTop, left: '62%',   label: '수권 (해양)',    color: '#4fc3f7', bg: 'rgba(58,159,214,0.10)',  border: 'rgba(79,195,247,0.22)'  },
          { top: geoLabelTop,   left: 14,      label: '지권 (지하층)',  color: '#c49a6c', bg: 'rgba(196,154,108,0.08)', border: 'rgba(196,154,108,0.18)' },
        ] as const).map(({ top, left, label, color, bg, border }) => (
          <div key={label} style={{
            position: 'absolute', left, top,
            fontFamily: '"Space Mono", monospace', fontSize: 9, fontWeight: 700,
            letterSpacing: '0.12em', textTransform: 'uppercase',
            padding: '2px 7px', borderRadius: 3, pointerEvents: 'none', zIndex: 5,
            color, background: bg, border: `1px solid ${border}`,
          }}>
            {label}
          </div>
        ))}

        {/* Tooltip */}
        <div ref={tooltipRef} style={{
          position: 'absolute', pointerEvents: 'none',
          background: 'rgba(10,22,40,0.92)', border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 6, padding: '6px 10px', fontSize: 11,
          color: '#e8f4ff', display: 'none', zIndex: 20,
          backdropFilter: 'blur(4px)', maxWidth: 140, lineHeight: 1.5,
        }} />

        {/* Mission HUD */}
        {hudData.activeMission && modal.type === 'none' && (
          <MissionHUD
            mission={hudData.activeMission}
            conditionStates={hudData.conditionStates}
            progress={hudData.progress}
            remainingSeconds={hudData.remainingSeconds}
          />
        )}

        {/* Mission Select */}
        {modal.type === 'select' && (
          <MissionSelect
            completedIds={completedIds}
            starMap={starMap}
            activeMissionId={activeMissionForBadge?.id ?? null}
            onSelect={handleSelectMission}
            onClose={() => setModal({ type: 'none' })}
          />
        )}

        {/* Mission Complete */}
        {modal.type === 'complete' && (
          <MissionComplete
            icon={modal.mission.icon}
            title={modal.mission.title}
            score={modal.result.score}
            elapsed={modal.result.elapsed}
            stars={modal.result.stars}
            science={modal.mission.science}
            summary={modal.mission.summary}
            onNext={handleNextMission}
            onContinue={() => setModal({ type: 'none' })}
          />
        )}

        {/* Mission Fail */}
        {modal.type === 'fail' && (
          <MissionFail
            metCount={modal.result.metCount}
            totalCount={modal.mission.conditions.length}
            science={modal.mission.science}
            onRetry={handleRetry}
            onClose={() => setModal({ type: 'none' })}
          />
        )}

        {/* Mission Quiz — 조건 달성 시 중간 퀴즈 */}
        {modal.type === 'quiz' && (
          <MissionQuizOverlay
            quiz={modal.quiz}
            onDone={() => {
              setModal({ type: 'none' })
              simRef.current.paused = false
            }}
          />
        )}
      </div>

      {/* ── RIGHT PANEL ── */}
      <RightPanel
        atmoPct={stats.atmoPct}
        hydroPct={stats.hydroPct}
        geoPct={stats.geoPct}
        flux={stats.flux}
        totalScore={totalScore}
        completedCount={completedIds.size}
        totalMissions={MISSIONS.length}
        starMap={starMap}
        events={events}
      />

      {/* ── CONTROLS ── */}
      <div style={{
        gridColumn: '1 / -1',
        borderTop: '1px solid rgba(255,255,255,0.08)',
        background: 'rgba(7,13,24,0.97)',
        backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'stretch',
      }}>
        {([
          { key: 'temp',  emoji: '🌡',  label: '온도',     display: `${controls.temp}°C`,  min: -20, max: 50,  cls: 'warm'  },
          { key: 'humid', emoji: '☁',   label: '습도',     display: `${controls.humid}%`,  min: 0,   max: 100, cls: ''      },
          { key: 'veg',   emoji: '🌲',  label: '식생',     display: `${controls.veg}%`,    min: 0,   max: 100, cls: 'green' },
          { key: 'human', emoji: '🏭',  label: '인간 활동', display: `${controls.human}%`, min: 0,   max: 100, cls: 'warm'  },
        ] as const).map(({ key, emoji, label, display, min, max, cls }) => (
          <div key={key} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '8px 14px', borderRight: '1px solid rgba(255,255,255,0.08)', gap: 5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontSize: 9, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(232,244,255,0.45)' }}>
                {emoji} {label}
              </span>
              <span style={{ fontFamily: '"Space Mono", monospace', fontSize: 11, color: '#e8f4ff' }}>{display}</span>
            </div>
            <input
              type="range" min={min} max={max}
              value={controls[key]}
              onChange={e => handleControl(key, +e.target.value)}
              className={`sim-slider${cls ? ` ${cls}` : ''}`}
              style={{ width: '100%', height: 3, borderRadius: 2, background: 'rgba(255,255,255,0.1)', outline: 'none', cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none' }}
            />
          </div>
        ))}

        {/* Speed + action buttons */}
        <div style={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '10px 14px', gap: 7 }}>
          <div style={{ display: 'flex', gap: 5 }}>
            {[1, 2, 5].map(s => (
              <button key={s} onClick={() => handleSpeed(s)} style={{
                padding: '4px 9px', borderRadius: 4,
                fontFamily: '"Space Mono", monospace', fontSize: 10, cursor: 'pointer',
                border: '1px solid rgba(255,255,255,0.08)',
                background: simSpeed === s ? 'rgba(255,255,255,0.08)' : 'transparent',
                color: simSpeed === s ? '#e8f4ff' : 'rgba(232,244,255,0.45)',
                transition: 'all 0.15s',
              }}>
                {s}×
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 7 }}>
            <button onClick={() => setModal({ type: 'select' })} style={ctrlBtn('#ffd54f', 'rgba(255,213,79,0.15)', 'rgba(255,213,79,0.3)')}>미션</button>
            <button onClick={handlePause} style={ctrlBtn(paused ? 'rgba(232,244,255,0.45)' : '#e8f4ff', paused ? 'transparent' : '#4fc3f7', paused ? 'rgba(255,255,255,0.08)' : '#4fc3f7')}>
              {paused ? '계속 진행' : '일시정지'}
            </button>
            <button onClick={handleReset} style={ctrlBtn('#ff6b6b', 'transparent', 'rgba(255,107,107,0.3)')}>초기화</button>
          </div>
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700&family=Space+Mono:wght@400;700&display=swap');
        @keyframes pdot { 0%,100%{opacity:1} 50%{opacity:.4} }
        @keyframes mcIn { from{transform:scale(0.8) translateY(20px);opacity:0} to{transform:scale(1) translateY(0);opacity:1} }
        .sim-slider::-webkit-slider-thumb { -webkit-appearance:none; width:13px; height:13px; border-radius:50%; background:#4fc3f7; box-shadow:0 0 5px rgba(79,195,247,.5); }
        .sim-slider.warm::-webkit-slider-thumb { background:#ffa040; box-shadow:0 0 5px rgba(255,160,64,.5); }
        .sim-slider.green::-webkit-slider-thumb { background:#4caf8a; box-shadow:0 0 5px rgba(76,175,138,.5); }
      `}</style>
    </div>
  )
}

function ctrlBtn(color: string, bg: string, border: string): React.CSSProperties {
  return {
    padding: '6px 12px', borderRadius: 6,
    fontFamily: '"Noto Sans KR", sans-serif', fontSize: 11, fontWeight: 500,
    cursor: 'pointer', border: `1px solid ${border}`,
    background: bg, color, transition: 'all 0.2s',
  }
}
