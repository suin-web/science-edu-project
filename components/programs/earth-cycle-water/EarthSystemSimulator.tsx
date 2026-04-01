'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import {
  Particle, Controls, FluxCounters, Zones,
  STATE, ZONE,
  computeZones, makeParticle, updateParticle,
} from './lib/simulation'
import { drawBackground, drawClouds, drawParticle, drawFluxArrows, buildTerrainGeometry, TerrainGeometry } from './lib/renderer'
import { MISSIONS, Mission, SimState, MissionQuiz } from './lib/missions'
import MissionHUD from './components/MissionHUD'
import MissionSelect from './components/MissionSelect'
import { MissionComplete, MissionFail, MissionQuizOverlay } from './components/MissionOverlays'
import RightPanel from './components/RightPanel'
import InstructionModal from './components/InstructionModal'

const PARTICLE_COUNT = 160

/* ── Types ─────────────────────────────────────── */
interface Stats {
  atmoPct: number; hydroPct: number; geoPct: number
  flux: { evap: number; prec: number; runoff: number; infil: number }
  iceCount: number; simDay: number
}

interface MissionRuntime {
  mission: Mission
  startTime: number
  sustainTimers: Record<string, number>
  condMet: Record<string, boolean>
  triggeredQuizIds: Set<string>
}

interface CompletionResult {
  stars: number; score: number; elapsed: number; metCount: number
  baseReward?: number; timeBonusScore?: number; starBonusScore?: number
}

type ModalState =
  | { type: 'none' }
  | { type: 'select' }
  | { type: 'complete'; result: CompletionResult; mission: Mission }
  | { type: 'fail';    result: CompletionResult; mission: Mission }
  | { type: 'quiz'; quiz: MissionQuiz; missionId: string }

export default function EarthSystemSimulator() {
  const canvasRef     = useRef<HTMLCanvasElement>(null)
  const wrapRef       = useRef<HTMLDivElement>(null)
  const tooltipRef    = useRef<HTMLDivElement>(null)
  const rafRef        = useRef<number>(0)
  const lastTimeRef   = useRef<number>(0)
  const terrainRef    = useRef<TerrainGeometry | null>(null)
  const [showInstructions, setShowInstructions] = useState(true);

  const [scale, setScale] = useState(1);

  // ✅ 스크롤이 생기지 않도록 윈도우 창 크기에 맞춰 scale을 계산합니다.
  useEffect(() => {
    const handleResize = () => {
      const windowWidth = window.innerWidth;
      const windowHeight = window.innerHeight - 80; // 상단 글로벌 네비게이션 바 여백(80px) 제외

      // 물의 순환 시뮬레이터의 기존 기준 해상도 (max-w-7xl = 1280px, h-[800px])
      const baseWidth = 1280;
      const baseHeight = 800;

      // 0.95를 곱해 상하좌우에 약간의 안전 여백을 둡니다.
      const widthRatio = (windowWidth * 0.95) / baseWidth;
      const heightRatio = (windowHeight * 0.95) / baseHeight;

      setScale(Math.min(widthRatio, heightRatio));
    };

    window.addEventListener('resize', handleResize);
    handleResize(); 
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
    lastVegChk:   50,
    lastLogMsg:   '',
  })

  const [stats, setStats]           = useState<Stats>({ atmoPct: 0, hydroPct: 70, geoPct: 20, flux: { evap: 0, prec: 0, runoff: 0, infil: 0 }, iceCount: 0, simDay: 0 })
  const [controls, setControls]     = useState<Controls>({ temp: 20, humid: 50, veg: 50, human: 0 })
  const [paused, setPaused]         = useState(false)
  const [simSpeed, setSimSpeed]     = useState(1)
  const [modal, setModal]           = useState<ModalState>({ type: 'none' })
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set())
  const [starMap, setStarMap]       = useState<Record<string, number>>({})
  const [totalScore, setTotalScore] = useState(0)
  const [events, setEvents]         = useState<{ type: string; msg: string; day: number }[]>([])

  const [hudData, setHudData]       = useState<{
    conditionStates: { id: string; met: boolean; sustainPct?: number }[]
    progress: number
    remainingSeconds: number
    activeMission: Mission | null
  }>({ conditionStates: [], progress: 0, remainingSeconds: 0, activeMission: null })

  const addEvent = useCallback((type: string, msg: string) => {
    const day = Math.floor(simRef.current.simTime / 60)
    setEvents(prev => {
      const next = [...prev, { type, msg, day }]
      return next.slice(-10)
    })
  }, [])

  const initParticles = useCallback(() => {
    const s = simRef.current
    s.particles = Array.from({ length: PARTICLE_COUNT }, () => makeParticle(s.W, s.zones))
  }, [])

  const resize = useCallback(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return

    const W = wrap.clientWidth
    const H = wrap.clientHeight

    simRef.current.W = W
    simRef.current.H = H
    simRef.current.zones = computeZones(W, H)
    canvas.width  = W * devicePixelRatio
    canvas.height = H * devicePixelRatio
    canvas.style.width  = W + 'px'
    canvas.style.height = H + 'px'
    const ctx = canvas.getContext('2d')
    if (ctx) ctx.scale(devicePixelRatio, devicePixelRatio)
    terrainRef.current = buildTerrainGeometry(W, H, simRef.current.zones)
  }, [])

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
    const timeBonusScore = Math.round(timeBonus * 2)
    const starBonusScore = (stars - 1) * 50
    const score = m.reward + timeBonusScore + starBonusScore
    setStarMap(prev => ({ ...prev, [m.id]: Math.max(prev[m.id] ?? 0, stars) }))
    setCompletedIds(prev => new Set([...prev, m.id]))
    setTotalScore(prev => prev + score)
    setModal({ type: 'complete', result: { stars, score, elapsed, metCount: m.conditions.length, baseReward: m.reward, timeBonusScore, starBonusScore }, mission: m })
    simRef.current.missionRT = null
    addEvent('mission', `✅ 미션 완료: "${m.title}"`)
  }, [addEvent])

  const failMission = useCallback((rt: MissionRuntime, metCount: number) => {
    setModal({ type: 'fail', result: { stars: 0, score: 0, elapsed: rt.mission.timeLimit, metCount }, mission: rt.mission })
    simRef.current.missionRT = null
    addEvent('warn', `❌ 미션 실패: "${rt.mission.title}"`)
  }, [addEvent])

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
      drawBackground(ctx, s.W, s.H, s.zones, s.simTime, terrain, s.controls.temp, s.controls.veg, s.controls.human)
    }
    drawClouds(ctx, s.particles)
    
    // 💡 추가: 현재 수권(바다)의 물 입자 비율을 계산합니다 (0.0 ~ 1.0)
    const currentHydroPct = s.particles.filter(p => p.zone === ZONE.HYDRO).length / (s.particles.length || 1);

    for (const p of s.particles) {
      // 💡 수정: 맨 마지막에 currentHydroPct를 추가로 넘겨줍니다.
      updateParticle(p, dt, s.W, s.zones, s.controls, s.simSpeed, s.fluxCounters, undefined, currentHydroPct)
    }
    for (const p of s.particles) drawParticle(ctx, p)
    if (terrain) drawFluxArrows(ctx, s.W, s.zones, s.controls, s.simSpeed, terrain)

    // ── 관찰 기록 (이벤트 로그) 자동 중계 로직 ──
    if (Math.floor(s.simTime) % 150 === 0) { // 약 2.5초마다 한 번씩 상황 분석
      const st = getCurrentSimState()
      let eventAdded = false
      
      // 1. 사용자의 급격한 슬라이더 조작 감지 (우선순위 높음)
      if (Math.abs(s.controls.temp - s.lastTempChk) > 8) {
        if (s.controls.temp < 0) addEvent('freeze', '온도 급강하: 강수가 눈으로 바뀌어 얼어붙습니다')
        else if (s.controls.temp > 35) addEvent('evap', '고온: 바다와 땅에서 수분이 빠르게 증발합니다')
        else addEvent('melt', '온도 상승: 빙하가 녹아 수권으로 유입됩니다')
        s.lastTempChk = s.controls.temp
        eventAdded = true
      }
      if (s.controls.human - s.lastHumanChk > 15) {
        addEvent('warn', '도시화 진행: 아스팔트로 인해 빗물이 스며들지 못합니다')
        s.lastHumanChk = s.controls.human
        eventAdded = true
      }
      if (s.controls.veg - simRef.current.lastVegChk > 20) {
        addEvent('prec', '식생 증가: 숲이 울창해지며 수분을 강하게 뿜어냅니다')
        simRef.current.lastVegChk = s.controls.veg
        eventAdded = true
      }

      // 2. 조작이 없을 때는 현재 자연 현상(흐름)을 스스로 분석해서 기록
      if (!eventAdded) {
        const pool = []
        
        // 플럭스(흐름) 기반 상황 판단
        if (st.precRate >= 4) pool.push({ t: 'prec', m: '집중 호우: 무거워진 구름에서 많은 비가 쏟아집니다' })
        if (st.evapRate >= 4 && st.veg > 60) pool.push({ t: 'evap', m: '활발한 증산 작용: 숲이 흡수한 물을 대기로 뿜어냅니다' })
        else if (st.evapRate >= 4) pool.push({ t: 'evap', m: '활발한 증발: 수권에서 기권으로 수증기가 대량 이동 중입니다' })
        
        if (st.runoffRate >= 4 && st.human > 50) pool.push({ t: 'warn', m: '홍수 경보: 콘크리트 위로 빗물이 빠르게 휩쓸려 나갑니다' })
        else if (st.runoffRate >= 2) pool.push({ t: 'prec', m: '하천 유출: 계곡물이 강을 이루며 바다로 흘러갑니다' })
        
        if (st.infiltRate >= 2 && st.veg > 50) pool.push({ t: 'prec', m: '토양 침투: 나무 뿌리가 빗물을 가둬 지하수를 천천히 보충합니다' })

        // 누적 비율 기반 상황 판단
        if (st.iceCount > 25) pool.push({ t: 'freeze', m: '빙하기 현상: 많은 물이 얼음 상태로 지표에 묶여 있습니다' })
        if (st.atmoPct > 25) pool.push({ t: 'evap', m: '다습한 대기: 대기 중에 수증기가 가득 차 구름이 두꺼워집니다' })

        // 조건에 맞는 현상이 있다면 무작위로 하나 골라서 출력 (똑같은 말 반복 방지)
        if (pool.length > 0) {
          const pick = pool[Math.floor(Math.random() * pool.length)]
          if (simRef.current.lastLogMsg !== pick.m) {
            addEvent(pick.t, pick.m)
            simRef.current.lastLogMsg = pick.m
          }
        }
      }
    }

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
          return { id: c.id, met: c._met ?? false, sustainPct: c.sustain ? Math.round(Math.min(1, (rt.sustainTimers[c.id] ?? 0) / c.sustain) * 100) : undefined }
        })
        const progress = Math.round(metCount / rt.mission.conditions.length * 100)
        const remaining = rt.mission.timeLimit - elapsed
        setHudData({ conditionStates, progress, remainingSeconds: remaining, activeMission: rt.mission })
        if (rt.mission.quiz) {
          const qId = rt.mission.quiz.triggerConditionId
          const triggerCond = rt.mission.conditions.find(c => c.id === qId)
          if (triggerCond?._met && !rt.triggeredQuizIds.has(rt.mission.quiz.id)) {
            rt.triggeredQuizIds.add(rt.mission.quiz.id)
            setModal({ type: 'quiz', quiz: rt.mission.quiz, missionId: rt.mission.id })
            simRef.current.paused = true
            setPaused(true)
          }
        }
        if (metCount === rt.mission.conditions.length) completeMission(rt, elapsed)
        else if (elapsed >= rt.mission.timeLimit) failMission(rt, metCount)
      }
      s.missionCheckTimer = 0
    }
  }, [addEvent, getCurrentSimState, completeMission, failMission])

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const s = simRef.current
    const canvas = canvasRef.current
    const tip    = tooltipRef.current
    if (!canvas || !tip) return
    const rect = canvas.getBoundingClientRect()

    const scaleX = canvas.clientWidth / rect.width
    const scaleY = canvas.clientHeight / rect.height
    const mx = (e.clientX - rect.left) * scaleX
    const my = (e.clientY - rect.top) * scaleY
    
    let closest: Particle | null = null, minD = 14
    for (const p of s.particles) {
      const d = Math.hypot(p.x - mx, p.y - my)
      if (d < minD) { minD = d; closest = p }
    }
    if (closest) {
      const sk: Record<string, string> = { vapor: '수증기', liquid: '액체', ice: '얼음' }
      const zk: Record<string, string> = { atmo: '기권', hydro: '수권', geo: '지권' }
      tip.innerHTML = `<b>${sk[closest.state]}</b><br>${zk[closest.zone]}<br>속도: ${Math.hypot(closest.vx, closest.vy).toFixed(2)}`
      tip.style.display = 'block'; tip.style.left = (mx + 14) + 'px'; tip.style.top  = (my - 8)  + 'px'
    } else {
      tip.style.display = 'none'
    }
  }, [])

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
    s.paused = false;
    setPaused(false);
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

  const startMission = useCallback((mission: Mission) => {
    const s = simRef.current
    const mCopy: Mission = { ...mission, conditions: mission.conditions.map(c => ({ ...c, _met: false })) }
    s.missionRT = { mission: mCopy, startTime: s.simTime, sustainTimers: {}, condMet: {}, triggeredQuizIds: new Set() }
    mCopy.conditions.forEach(c => { s.missionRT!.sustainTimers[c.id] = 0 })
    setModal({ type: 'none' })
    setHudData({ conditionStates: mCopy.conditions.map(c => ({ id: c.id, met: false })), progress: 0, remainingSeconds: mCopy.timeLimit, activeMission: mCopy })
    addEvent('mission', `미션 시작: "${mission.title}"`)
  }, [addEvent])

  const handleSelectMission = useCallback((mission: Mission) => {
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

  useEffect(() => {
    resize()
    initParticles()
    rafRef.current = requestAnimationFrame(loop)
    addEvent('mission', '상단 [미션 선택]으로 탐구를 시작하세요')
    const handleResize = () => resize()
    window.addEventListener('resize', handleResize)
    return () => { cancelAnimationFrame(rafRef.current); window.removeEventListener('resize', handleResize) }
  }, [resize, initParticles, loop, addEvent])

  const zones = simRef.current.zones
  const activeMissionForBadge = simRef.current.missionRT?.mission ?? null

  return (
    <div 
      className="fixed left-0 w-full bottom-0 overflow-hidden bg-slate-100"
      style={{ top: '80px' }}
    >
      <div 
        className="absolute top-1/2 left-1/2"
        style={{ 
          width: '1280px', 
          height: '800px',
          marginLeft: '-640px', // width(1280)의 절반
          marginTop: '-400px',  // height(800)의 절반
          transform: `scale(${scale})`,
          transformOrigin: 'center center' 
        }}
      >
        <div className="grid grid-cols-[1fr_300px] grid-rows-[48px_1fr_100px] w-full h-full bg-[#070d18] text-[#e8f4ff] font-sans overflow-hidden border border-slate-800 rounded-3xl shadow-2xl">
          <InstructionModal 
            isOpen={showInstructions} 
            onClose={() => setShowInstructions(false)} 
          />

          {/* ── 1. HEADER (SI 통합 스타일) ── */}
          <header className="col-span-full flex items-center gap-4 px-5 border-b border-white/10 bg-slate-900/90 backdrop-blur-md z-30">
            <div className="w-2 h-2 rounded-full bg-[#4caf8a] animate-pulse shadow-[0_0_6px_#4caf8a]" />
            <h1 className="font-mono text-sm text-slate-400 font-bold tracking-tighter uppercase">
              지구 시스템 물의 순환 
            </h1>

            <div className="flex gap-4 ml-auto">
              <button 
                onClick={() => setShowInstructions(true)}
                className="w-7 h-7 flex items-center justify-center rounded-full bg-slate-800 border border-slate-600 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors font-bold text-xs"
                title="프로그램 설명서"
              >
                ?
              </button>

              <div className="flex items-center gap-4 border-l border-slate-700 pl-4">
                {[
                { label: '시간', value: `${stats.simDay}일` },
                { label: '입자', value: `${PARTICLE_COUNT}` },
                { label: '점수', value: `${totalScore}`, highlight: true },
              ].map(({ label, value, highlight }) => (
                <div key={label} className="font-mono text-[10px] text-slate-500 uppercase tracking-tighter">
                  {label}: <span className={highlight ? 'text-[#ffd54f]' : 'text-blue-400'}>{value}</span>
                </div>
              ))}
              </div>
            </div>
          </header>

          {/* ── 2. CANVAS AREA ── */}
          <div ref={wrapRef} className="relative overflow-hidden bg-[#0a1628]">
            <canvas
              ref={canvasRef}
              className="block w-full h-full cursor-crosshair"
              onMouseMove={handleMouseMove}
              onMouseLeave={() => { if (tooltipRef.current) tooltipRef.current.style.display = 'none' }}
            />

            {/* SI 라벨 스타일 권역 표시 */}
            {[
              { top: (zones.atmo?.y ?? 0) + 12,  left: 14,      label: '기권', color: '#7ec8e3' },
              { top: (zones.hydro?.y ?? 0) + 22, left: '65%',   label: '수권', color: '#4fc3f7' },
              { top: (zones.geo?.y ?? 0) + 10,   left: 14,      label: '지권', color: '#c49a6c' },
            ].map(({ top, left, label, color }) => (
              <div key={label} style={{ top, left, color }} className="absolute font-mono text-[9px] font-bold tracking-[0.15em] uppercase px-2 py-0.5 bg-black/20 border border-current/20 rounded pointer-events-none z-10">
                {label}
              </div>
            ))}

            <div ref={tooltipRef} className="absolute hidden pointer-events-none bg-slate-900/95 border border-white/10 rounded-md px-3 py-2 text-xs text-white backdrop-blur-sm z-50 shadow-xl font-sans" />

            {/* Mission HUD */}
            {hudData.activeMission && modal.type === 'none' && (
              <div className="absolute top-4 right-4 z-25 animate-in slide-in-from-top-4 duration-500">
                <MissionHUD
                  mission={hudData.activeMission}
                  conditionStates={hudData.conditionStates}
                  progress={hudData.progress}
                  remainingSeconds={hudData.remainingSeconds}
                />
              </div>
            )}

            {/* Modals & Overlays */}
            {modal.type === 'select' && (
              <MissionSelect completedIds={completedIds} starMap={starMap} activeMissionId={activeMissionForBadge?.id ?? null} onSelect={handleSelectMission} onClose={() => setModal({ type: 'none' })} />
            )}
            {modal.type === 'complete' && (
              <MissionComplete icon={modal.mission.icon} title={modal.mission.title} score={modal.result.score} elapsed={modal.result.elapsed} stars={modal.result.stars} science={modal.mission.science} 
              summary={modal.mission.summary || ""} 
              baseReward={modal.result.baseReward || 0}
              timeBonusScore={modal.result.timeBonusScore || 0}
              starBonusScore={modal.result.starBonusScore || 0}
              onNext={handleNextMission} onContinue={() => setModal({ type: 'none' })} />
            )}
            {modal.type === 'fail' && (
              <MissionFail metCount={modal.result.metCount} totalCount={modal.mission.conditions.length} science={modal.mission.science} onRetry={handleRetry} onClose={() => setModal({ type: 'none' })} />
            )}
            {modal.type === 'quiz' && (
            <MissionQuizOverlay quiz={modal.quiz} onDone={() => { 
              setModal({ type: 'none' }); 
              simRef.current.paused = false;
              setPaused(false); // 💡 추가: 퀴즈 끝나면 버튼 글씨도 원래대로
            }} />
          )}
          </div>

          {/* ── 3. RIGHT PANEL ── */}
          <RightPanel
            atmoPct={stats.atmoPct} hydroPct={stats.hydroPct} geoPct={stats.geoPct} flux={stats.flux}
            totalScore={totalScore} completedCount={completedIds.size} totalMissions={MISSIONS.length}
            starMap={starMap} events={events}
            activeMissionTitle={activeMissionForBadge ? activeMissionForBadge.title : null}
            onOpenMissionSelect={() => setModal({ type: 'select' })}
          />

    {/* ── 4. CONTROLS (Footer) ── */}
          <footer className="col-span-full border-t-2 border-slate-700 bg-slate-800 flex items-stretch">
            {[
              { key: 'temp',  emoji: '🌡',  label: '온도', display: `${controls.temp}°C`,  min: -20, max: 50,  cls: 'warm'  },
              { key: 'humid', emoji: '☁',   label: '습도',    display: `${controls.humid}%`,  min: 0,   max: 100, cls: ''      },
              { key: 'veg',   emoji: '🌲',  label: '식생',  display: `${controls.veg}%`,    min: 0,   max: 100, cls: 'green' },
              { key: 'human', emoji: '🏭',  label: '인간 활동',   display: `${controls.human}%`, min: 0,   max: 100, cls: 'warm'  },
            ].map(({ key, emoji, label, display, min, max, cls }) => (
              <div key={key} className="flex-1 flex flex-col justify-center px-6 border-r border-slate-700 space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                    {emoji} {label}
                  </span>
                  <span className="font-mono text-sm font-bold text-blue-400">{display}</span>
                </div>
                <input
                  type="range" min={min} max={max}
                  value={controls[key as keyof Controls]}
                  onChange={e => handleControl(key as keyof Controls, +e.target.value)}
                  className={`sim-slider w-full h-1 bg-slate-600 rounded-full appearance-none cursor-pointer outline-none ${cls}`}
                />
              </div>
            ))}

            {/* Action Buttons */}
            <div className="flex flex-col justify-center px-5 gap-1 min-w-[140px]">
              <div className="flex gap-1">
                {[1, 2, 5].map(s => (
                  <button key={s} onClick={() => handleSpeed(s)} className={`flex-1 font-mono text-[11px] font-bold py-1 rounded transition-colors ${simSpeed === s ? 'bg-blue-500 text-white shadow-[0_0_8px_rgba(59,130,246,0.4)]' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
                    {s}X
                  </button>
                ))}
              </div>
              <button onClick={handlePause} className={`w-full py-1.5 rounded text-[11px] font-bold tracking-tighter uppercase transition-all border ${paused ? 'bg-blue-500 text-white border-blue-500' : 'bg-slate-700 text-slate-300 hover:bg-slate-600 border-slate-600'}`}>
                {paused ? '계속 진행' : '일시 정지'}
              </button>
              <button onClick={handleReset} className="w-full py-1 rounded text-[9px] font-bold uppercase text-red-400 hover:bg-red-500/10 border border-red-500/30 transition-all">
                초기화
              </button>
            </div>
          </footer>
        </div>
      </div>

      {/* Global SI Styles */}
      <style jsx global>{`
        .sim-slider::-webkit-slider-thumb { -webkit-appearance:none; width:14px; height:14px; border-radius:50%; background:#4fc3f7; box-shadow:0 0 6px rgba(79,195,247,.6); cursor:pointer; }
        .sim-slider.warm::-webkit-slider-thumb { background:#ffa040; box-shadow:0 0 6px rgba(255,160,64,.6); }
        .sim-slider.green::-webkit-slider-thumb { background:#4caf8a; box-shadow:0 0 6px rgba(76,175,138,.6); }
      `}</style>
    </div>
  )
}