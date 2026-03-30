'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import {
  Particle, Controls, FluxCounters, Zones,
  STATE, ZONE,
  computeZones, makeParticle, updateParticle,
  getEvapRate, getPrecipRate,
} from './lib/simulation'
import { drawBackground, drawClouds, drawParticle, drawFluxArrows, buildTerrainGeometry, TerrainGeometry } from './lib/renderer'
import { MISSIONS, Mission, SimState } from './lib/missions'
import MissionHUD from './components/MissionHUD'
import MissionSelect from './components/MissionSelect'
import { MissionComplete, MissionFail } from './components/MissionOverlays'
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
}

interface CompletionResult {
  stars: number; score: number; elapsed: number; metCount: number
}

type ModalState =
  | { type: 'none' }
  | { type: 'select' }
  | { type: 'complete'; result: CompletionResult; mission: Mission }
  | { type: 'fail';    result: CompletionResult; mission: Mission }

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
  // 기권: top of sky
  const atmoLabelTop  = zones.atmo  ? zones.atmo.y  + 12 : 12
  // 수권: ocean area (right half) — label floats at sea surface
  const hydroLabelTop = zones.hydro ? zones.hydro.y + 28 : 258
  // 지권: underground band
  const geoLabelTop   = zones.geo   ? zones.geo.y   + 12 : 430

  const activeMissionForBadge = simRef.current.missionRT?.mission ?? null

  return (
    <div className="w-full h-[calc(100vh-80px)] mt-18 bg-slate-950 text-slate-100 flex flex-col font-sans overflow-hidden border border-slate-800 rounded-3xl shadow-2xl my-4 max-w-7xl mx-auto">

      {/* ── HEADER ── */}
      <header className="h-14 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 flex justify-between items-center px-6 z-30">
        <div className="flex items-center gap-4">
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.6)]"></div>
          <h1 className="text-sm font-bold tracking-widest text-blue-400 uppercase font-mono">
            지구시스템 물의 순환 시뮬레이터
          </h1>

        {/* Mission badge */}
        <button 
          onClick={() => setModal({ type: 'select' })}
          className="flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/30 rounded-full px-3 py-1 hover:bg-yellow-500/20 transition-colors"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-ping"></div>
            <span className="text-[11px] font-bold text-yellow-400">
              {activeMissionForBadge ? activeMissionForBadge.title : '탐구 미션 선택'}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex gap-6 font-mono text-[11px]">
            <span className="text-slate-500 uppercase">시간: <b className="text-slate-200">{stats.simDay}일</b></span>
            <span className="text-slate-500 uppercase">물 입자: <b className="text-slate-200">{PARTICLE_COUNT}</b></span>
            <span className="text-slate-500 uppercase">점수: <b className="text-yellow-400">{totalScore}</b></span>
          </div>
        </div>
      </header>

      {/* ── 2. MAIN CONTENT AREA ── */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* CANVAS: 지구 환경 시각화 */}
        <div ref={wrapRef} className="flex-1 bg-slate-900 relative group">
          <canvas
            ref={canvasRef}
            className="w-full h-full cursor-crosshair"
            onMouseMove={handleMouseMove}
          />
          
          {/* 권역 라벨 (기존 로직 유지) */}
          <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none">
            <span className="bg-blue-500/10 border border-blue-400/20 text-blue-300 text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-tighter">Atmosphere</span>
          </div>

          {/* 툴팁 (기존 로직 유지) */}
          <div ref={tooltipRef} className="absolute hidden pointer-events-none bg-slate-900/95 border border-slate-700 p-2 rounded-lg text-[10px] backdrop-blur-sm z-50 shadow-xl" />

          {/* 미션 HUD (캔버스 내부 오버레이) */}
          {hudData.activeMission && modal.type === 'none' && (
            <div className="absolute top-4 right-4 animate-in slide-in-from-right-4 duration-500">
              <MissionHUD
                mission={hudData.activeMission}
                conditionStates={hudData.conditionStates}
                progress={hudData.progress}
                remainingSeconds={hudData.remainingSeconds}
              />
            </div>
          )}
        </div>

        {/* RIGHT PANEL: 데이터 분석 정보 */}
        <div className="w-72 border-l border-slate-800 shadow-2xl">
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
        </div>
      </main>

      {/* ── CONTROLS ── */}
      <footer className="h-40 bg-slate-900 border-t border-slate-800 p-6 flex gap-8 items-center z-30">
        <div className="flex-1 grid grid-cols-4 gap-6">
          {[
            { key: 'temp',  icon: '🌡️', label: '온도', unit: '°C' },
            { key: 'humid', icon: '💧', label: '습도',    unit: '%' },
            { key: 'veg',   icon: '🌲', label: '식생',  unit: '%' },
            { key: 'human', icon: '🏭', label: '인간 활동',   unit: '%' },
          ].map((ctrl) => (
            <div key={ctrl.key} className="space-y-3">
              <div className="flex justify-between items-end">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{ctrl.icon} {ctrl.label}</span>
                <span className="text-xs font-mono text-blue-400 font-bold">{controls[ctrl.key as keyof typeof controls]}{ctrl.unit}</span>
              </div>
              <input
                type="range"
                min={ctrl.key === 'temp' ? -20 : 0}
                max={ctrl.key === 'temp' ? 50 : 100}
                value={controls[ctrl.key as keyof typeof controls]}
                onChange={(e) => handleControl(ctrl.key as any, +e.target.value)}
                className="w-full accent-blue-500 bg-slate-800 h-1 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          ))}
        </div>

        {/* 시뮬레이션 제어 버튼군 */}
        <div className="flex flex-col gap-3 min-w-[120px]">
          <div className="flex justify-between gap-1">
            {[1, 2, 5].map(s => (
              <button 
                key={s} 
                onClick={() => handleSpeed(s)}
                className={`flex-1 py-1 rounded text-[10px] font-mono transition-colors ${simSpeed === s ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-500 hover:bg-slate-700'}`}
              >
                {s}X
              </button>
            ))}
          </div>
          <button 
            onClick={handlePause}
            className={`w-full py-2 rounded-lg text-xs font-bold transition-all active:scale-95 ${paused ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 border border-slate-700'}`}
          >
            {paused ? '▶ 계속 진행' : '⏸ 일시 정지'}
          </button>
          <button 
            onClick={handleReset}
            className="w-full py-2 rounded-lg text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20"
          >
            초기화
          </button>
        </div>
      </footer>

      {modal.type === 'select' && (
        <MissionSelect 
          completedIds={completedIds} starMap={starMap} 
          activeMissionId={activeMissionForBadge?.id ?? null} 
          onSelect={handleSelectMission} onClose={() => setModal({ type: 'none' })} 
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
            onNext={handleNextMission}
            onContinue={() => setModal({ type: 'none' })}
          />
        )}

        {/* Mission Fail*/}
        {modal.type === 'fail' && (
          <MissionFail
            metCount={modal.result.metCount}
            totalCount={modal.mission.conditions.length}
            science={modal.mission.science}
            onRetry={handleRetry}
            onClose={() => setModal({ type: 'none' })}
          />
        )}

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
