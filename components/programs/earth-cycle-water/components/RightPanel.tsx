'use client'

import { useRef, useEffect } from 'react'

interface FluxDisplay { evap: number; prec: number; runoff: number; infil: number }
interface EventEntry  { type: string; msg: string; day: number }

interface RightPanelProps {
  atmoPct: number; hydroPct: number; geoPct: number
  flux: FluxDisplay
  totalScore: number; completedCount: number; totalMissions: number
  starMap: Record<string, number>
  events: EventEntry[]
  activeMissionTitle: string | null
  onOpenMissionSelect: () => void
}

const LOG_ICONS: Record<string, string> = {
  evap:'🔴', prec:'💧', freeze:'❄️', melt:'💦', warn:'⚠️', mission:'🎯',
}

export default function RightPanel({
  atmoPct, hydroPct, geoPct, flux,
  totalScore, completedCount, totalMissions, starMap, events, activeMissionTitle, onOpenMissionSelect
}: RightPanelProps) {
  const totalStars = Object.values(starMap).reduce((s, v) => s + v, 0)
  const starStr = '⭐'.repeat(Math.min(totalStars, 6)) + '☆'.repeat(Math.max(0, 6 - Math.min(totalStars, 6)))

  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [events])

  return (
    <aside style={{
      borderLeft: '1px solid #334155', // 부드러운 경계선
      background: '#1e293b',           // 눈이 편안한 다크 그레이 (Slate 800)
      display: 'flex', flexDirection: 'column',
      overflowY: 'hidden', overflowX: 'hidden',
    }}>

      {/* ── 물 분포 현황 ── */}
      <Section title="물 분포 현황">
        <BalanceRow label="기권" pct={atmoPct} color="#38bdf8" />
        <BalanceRow label="수권" pct={hydroPct} color="#0284c7" />
        <BalanceRow label="지권" pct={geoPct}   color="#d97706" />
      </Section>

      {/* ── 순환 흐름 ── */}
      <Section title="순환 흐름 (입자/초)">
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6 }}>
          <FluxCard label="증발"     value={flux.evap}   color="#fb923c" />
          <FluxCard label="강수"     value={flux.prec}   color="#38bdf8" />
          <FluxCard label="지표유출" value={flux.runoff} color="#34d399" />
          <FluxCard label="침투"     value={flux.infil}  color="#fbbf24" />
        </div>
      </Section>

      {/* ── 학습 기록 ── */}
      <Section title="학습 기록">
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
          <span style={{ fontSize:11, color:'#94a3b8', fontFamily:'"Space Mono",monospace', textTransform:'uppercase', letterSpacing:'0.06em' }}>총 점수</span>
          <span style={{ fontFamily:'"Space Mono",monospace', fontSize:16, fontWeight:700, color:'#fbbf24' }}>{totalScore}</span>
        </div>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
          <span style={{ fontSize:11, color:'#94a3b8', fontFamily:'"Space Mono",monospace', textTransform:'uppercase', letterSpacing:'0.06em' }}>획득 별</span>
          <span style={{ fontSize:14, letterSpacing:2 }}>{starStr}</span>
        </div>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <span style={{ fontSize:11, color:'#94a3b8', fontFamily:'"Space Mono",monospace', textTransform:'uppercase', letterSpacing:'0.06em' }}>완료</span>
          <span style={{ fontFamily:'"Space Mono",monospace', fontSize:16, fontWeight:700, color:'#34d399' }}>{completedCount} / {totalMissions}</span>
        </div>

        <button
          onClick={onOpenMissionSelect}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            padding: '10px', background: 'rgba(251, 191, 36, 0.1)',
            border: '1px solid rgba(251, 191, 36, 0.3)', borderRadius: 6,
            cursor: 'pointer', transition: 'all 0.2s', marginTop: 4
          }}
          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(251, 191, 36, 0.15)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'rgba(251, 191, 36, 0.1)')}
        >
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#fbbf24', boxShadow: '0 0 6px rgba(251,191,36,0.6)' }} />
          <span style={{ fontSize: 11, fontWeight: 700, color: '#fbbf24', letterSpacing: '0.05em' }}>
            {activeMissionTitle ? activeMissionTitle : '미션 선택하기'}
          </span>
        </button>
      </Section>

      {/* ── 관찰 기록 (스크롤, 최신이 위) ── */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', padding:'10px 14px' }}>
        <div style={{ fontSize:10, fontWeight:700, letterSpacing:'0.14em', textTransform:'uppercase', color:'#38bdf8', marginBottom:8, fontFamily:'"Space Mono",monospace' }}>
          관찰 기록
        </div>
        <div ref={scrollRef} style={{ flex:1, overflowY:'auto', display:'flex', flexDirection:'column', gap:0 }}>
          {events.map((e, i) => (
            <div key={i} style={{
              padding:'5px 0',
              borderBottom: i < events.length - 1 ? '1px solid #334155' : 'none',
              display:'flex', gap:8, lineHeight:1.5,
            }}>
              <span style={{ fontFamily:'"Space Mono",monospace', fontSize:9, color:'#64748b', flexShrink:0, paddingTop:1 }}>
                D{e.day}
              </span>
              <span style={{ flexShrink:0, fontSize:12 }}>{LOG_ICONS[e.type] ?? '•'}</span>
              <span style={{ fontSize:11, color:'#e2e8f0', lineHeight:1.5 }}>{e.msg}</span>
            </div>
          ))}
          {events.length === 0 && (
            <div style={{ fontSize:11, color:'#64748b', fontStyle:'italic' }}>
              슬라이더를 조작해보세요
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ padding:'12px 14px', borderBottom:'1px solid #334155' }}>
      <div style={{ fontSize:10, fontWeight:700, letterSpacing:'0.14em', textTransform:'uppercase', color:'#38bdf8', marginBottom:10, fontFamily:'"Space Mono",monospace' }}>
        {title}
      </div>
      {children}
    </div>
  )
}

function BalanceRow({ label, pct, color }: { label: string; pct: number; color: string }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
      <span style={{ fontSize:11, color:'#cbd5e1', width:38, flexShrink:0, fontWeight:500 }}>{label}</span>
      <div style={{ flex:1, height:7, background:'#334155', borderRadius:4, overflow:'hidden' }}>
        <div style={{ height:'100%', borderRadius:4, background:color, width:`${pct}%`, transition:'width 0.4s ease' }} />
      </div>
      <span style={{ fontFamily:'"Space Mono",monospace', fontSize:11, color:'#f8fafc', width:32, textAlign:'right', flexShrink:0, fontWeight:700 }}>
        {pct}%
      </span>
    </div>
  )
}

function FluxCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ background:'#0f172a', border:'1px solid #334155', borderRadius:7, padding:'8px 10px' }}>
      <div style={{ fontSize:9, letterSpacing:'0.08em', textTransform:'uppercase', color:'#94a3b8', marginBottom:3, fontFamily:'"Space Mono",monospace' }}>{label}</div>
      <div style={{ fontFamily:'"Space Mono",monospace', fontSize:16, fontWeight:700, color }}>{value}</div>
    </div>
  )
}