'use client'

interface FluxDisplay { evap: number; prec: number; runoff: number; infil: number }
interface EventEntry  { type: string; msg: string; day: number }

interface RightPanelProps {
  atmoPct:   number
  hydroPct:  number
  geoPct:    number
  flux:      FluxDisplay
  totalScore: number
  completedCount: number
  totalMissions:  number
  starMap:   Record<string, number>
  events:    EventEntry[]
}

const LOG_ICONS: Record<string, string> = {
  evap: '🔴', prec: '💧', freeze: '❄️', melt: '💦', warn: '⚠️', mission: '🎯',
}

export default function RightPanel({
  atmoPct, hydroPct, geoPct, flux,
  totalScore, completedCount, totalMissions, starMap, events,
}: RightPanelProps) {
  const totalStars = Object.values(starMap).reduce((s, v) => s + v, 0)
  const starDisplay = '⭐'.repeat(Math.min(totalStars, 6)) + '☆'.repeat(Math.max(0, 6 - Math.min(totalStars, 6)))

  return (
    <aside style={{
      borderLeft: '1px solid rgba(255,255,255,0.08)',
      background: 'rgba(7,13,24,0.6)',
      display: 'flex', flexDirection: 'column',
      overflowY: 'auto', overflowX: 'hidden',
    }}>
      {/* Water balance */}
      <Section title="물 분포 현황">
        <BalanceRow label="기권"  pct={atmoPct}  color="#7ec8e3" />
        <BalanceRow label="수권"  pct={hydroPct} color="#3a9fd6" />
        <BalanceRow label="지권"  pct={geoPct}   color="#c49a6c" />
      </Section>

      {/* Flux */}
      <Section title="순환 흐름 (입자/초)">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
          <FluxCard label="증발"     value={flux.evap}   color="#ffa040" />
          <FluxCard label="강수"     value={flux.prec}   color="#7ec8e3" />
          <FluxCard label="지표유출" value={flux.runoff} color="#4caf8a" />
          <FluxCard label="침투"     value={flux.infil}  color="#c49a6c" />
        </div>
      </Section>

      {/* Score */}
      <Section title="학습 기록">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontSize: 10, color: 'rgba(232,244,255,0.45)' }}>총 점수</span>
          <span style={{ fontFamily: '"Space Mono", monospace', fontSize: 14, fontWeight: 700, color: '#ffd54f' }}>
            {totalScore}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontSize: 10, color: 'rgba(232,244,255,0.45)' }}>획득한 별</span>
          <span style={{ fontSize: 14, letterSpacing: 2 }}>{starDisplay}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 10, color: 'rgba(232,244,255,0.45)' }}>완료 미션</span>
          <span style={{ fontFamily: '"Space Mono", monospace', fontSize: 14, fontWeight: 700, color: '#4caf8a' }}>
            {completedCount} / {totalMissions}
          </span>
        </div>
      </Section>

      {/* Event log */}
      <Section title="관찰 기록" last>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {events.map((e, i) => (
            <div key={i} style={{
              padding: '3px 0', borderBottom: i < events.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
              display: 'flex', gap: 7, fontSize: 10, color: 'rgba(232,244,255,0.45)', lineHeight: 1.6,
            }}>
              <span style={{ fontFamily: '"Space Mono", monospace', fontSize: 9, color: 'rgba(255,255,255,0.2)', flexShrink: 0 }}>
                D{e.day}
              </span>
              <span style={{ flexShrink: 0 }}>{LOG_ICONS[e.type] ?? '•'}</span>
              <span>{e.msg}</span>
            </div>
          ))}
        </div>
      </Section>
    </aside>
  )
}

function Section({ title, children, last }: { title: string; children: React.ReactNode; last?: boolean }) {
  return (
    <div style={{
      padding: '12px 14px',
      borderBottom: last ? 'none' : '1px solid rgba(255,255,255,0.08)',
      flex: last ? 1 : undefined,
    }}>
      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(232,244,255,0.45)', marginBottom: 10 }}>
        {title}
      </div>
      {children}
    </div>
  )
}

function BalanceRow({ label, pct, color }: { label: string; pct: number; color: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 7 }}>
      <span style={{ fontSize: 10, color: 'rgba(232,244,255,0.45)', width: 42, flexShrink: 0 }}>{label}</span>
      <div style={{ flex: 1, height: 5, background: 'rgba(255,255,255,0.06)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ height: '100%', borderRadius: 3, background: color, width: `${pct}%`, transition: 'width 0.4s ease' }} />
      </div>
      <span style={{ fontFamily: '"Space Mono", monospace', fontSize: 10, color: '#e8f4ff', width: 30, textAlign: 'right', flexShrink: 0 }}>
        {pct}%
      </span>
    </div>
  )
}

function FluxCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6, padding: '7px 9px' }}>
      <div style={{ fontSize: 9, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(232,244,255,0.45)', marginBottom: 2 }}>{label}</div>
      <div style={{ fontFamily: '"Space Mono", monospace', fontSize: 12, fontWeight: 700, color }}>{value}</div>
    </div>
  )
}
