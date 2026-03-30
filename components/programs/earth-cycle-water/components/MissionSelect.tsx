'use client'

import { MISSIONS, Mission } from '../lib/missions'

interface MissionSelectProps {
  completedIds: Set<string>
  starMap: Record<string, number>
  activeMissionId: string | null
  onSelect: (mission: Mission) => void
  onClose: () => void
}

const DIFF_LABEL: Record<string, string> = { easy: '쉬움', normal: '보통', hard: '어려움' }
const DIFF_COLOR: Record<string, { bg: string; color: string; border: string }> = {
  easy:   { bg: 'rgba(76,175,138,0.15)',  color: '#4caf8a', border: 'rgba(76,175,138,0.3)' },
  normal: { bg: 'rgba(79,195,247,0.12)',  color: '#4fc3f7', border: 'rgba(79,195,247,0.25)' },
  hard:   { bg: 'rgba(255,160,64,0.12)',  color: '#ffa040', border: 'rgba(255,160,64,0.25)' },
}

export default function MissionSelect({ completedIds, starMap, activeMissionId, onSelect, onClose }: MissionSelectProps) {
  return (
    <div
      style={{
        position: 'absolute', inset: 0, zIndex: 60,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(7,13,24,0.82)', backdropFilter: 'blur(4px)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div style={{
        background: '#0b1525', border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 14, width: 'min(540px, 92vw)',
        maxHeight: '80vh', display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 20px 12px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#e8f4ff' }}>🗺 미션 선택</h2>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none', color: 'rgba(232,244,255,0.45)',
              fontSize: 18, cursor: 'pointer', padding: '2px 6px', borderRadius: 4,
            }}
          >✕</button>
        </div>

        {/* List */}
        <div style={{ overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {MISSIONS.map((m) => {
            const isCompleted = completedIds.has(m.id)
            const isActive    = activeMissionId === m.id
            const stars       = starMap[m.id] ?? 0
            const starStr     = '⭐'.repeat(stars) + '☆'.repeat(3 - stars)
            const dc          = DIFF_COLOR[m.difficulty]

            return (
              <div
                key={m.id}
                onClick={() => onSelect(m)}
                style={{
                  background: isActive ? 'rgba(255,213,79,0.06)' : 'rgba(255,255,255,0.04)',
                  border: isActive
                    ? '1px solid rgba(255,213,79,0.6)'
                    : isCompleted
                    ? '1px solid rgba(76,175,138,0.4)'
                    : '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 10, padding: '12px 14px', cursor: 'pointer',
                  display: 'flex', gap: 12, alignItems: 'flex-start',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.07)')}
                onMouseLeave={e => (e.currentTarget.style.background = isActive ? 'rgba(255,213,79,0.06)' : 'rgba(255,255,255,0.04)')}
              >
                <div style={{ fontSize: 24, flexShrink: 0, marginTop: 2 }}>{m.icon}</div>
                <div style={{ flex: 1 }}>
                  {/* Name row */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#e8f4ff' }}>{m.title}</span>
                    <span style={{
                      fontSize: 9, padding: '1px 6px', borderRadius: 3, fontWeight: 700, letterSpacing: '0.06em',
                      background: dc.bg, color: dc.color, border: `1px solid ${dc.border}`,
                    }}>
                      {DIFF_LABEL[m.difficulty]}
                    </span>
                    {isCompleted && (
                      <span style={{
                        fontSize: 10, color: '#4caf8a',
                        background: 'rgba(76,175,138,0.12)', border: '1px solid rgba(76,175,138,0.25)',
                        borderRadius: 3, padding: '1px 6px',
                      }}>완료</span>
                    )}
                  </div>
                  <div style={{ fontSize: 11, color: 'rgba(232,244,255,0.45)', lineHeight: 1.5 }}>
                    {m.description}
                  </div>
                  <div style={{ fontSize: 12, marginTop: 5 }}>
                    {starStr} &nbsp;
                    <span style={{ fontSize: 10, color: 'rgba(232,244,255,0.35)' }}>+{m.reward}점</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
