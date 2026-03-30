'use client'

import { Mission, SimState } from '../lib/missions'

interface ConditionState {
  id: string
  met: boolean
  sustainPct?: number
}

interface MissionHUDProps {
  mission: Mission
  conditionStates: ConditionState[]
  progress: number          // 0–100
  remainingSeconds: number
}

export default function MissionHUD({ mission, conditionStates, progress, remainingSeconds }: MissionHUDProps) {
  const isUrgent = remainingSeconds < 20
  const isComplete = progress >= 100

  return (
    <div style={{
      position: 'absolute', top: 12, right: 14, width: 240, zIndex: 25,
      pointerEvents: 'none',
    }}>
      <div style={{
        background: 'rgba(7,13,24,0.88)',
        border: '1px solid rgba(255,213,79,0.2)',
        borderRadius: 8, padding: '12px 14px',
        backdropFilter: 'blur(6px)',
        pointerEvents: 'all',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <span style={{ fontFamily: '"Space Mono", monospace', fontSize: 9, color: '#ffd54f', letterSpacing: '0.1em' }}>
            MISSION {mission.id}
          </span>
          <span style={{ fontSize: 14 }}>{mission.icon}</span>
        </div>

        <div style={{ fontSize: 12, fontWeight: 700, color: '#e8f4ff', lineHeight: 1.3, marginBottom: 6 }}>
          {mission.title}
        </div>

        <div style={{ fontSize: 10, color: 'rgba(232,244,255,0.45)', lineHeight: 1.5, marginBottom: 8 }}>
          {mission.description}
        </div>

        {/* Hint */}
        <div style={{
          fontSize: 10, color: 'rgba(79,195,247,0.7)',
          background: 'rgba(79,195,247,0.06)', borderRadius: 4,
          padding: '4px 7px', marginBottom: 10, lineHeight: 1.4,
          borderLeft: '2px solid rgba(79,195,247,0.3)',
        }}>
          {mission.hint}
        </div>

        {/* Conditions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {mission.conditions.map((cond) => {
            const cs = conditionStates.find(c => c.id === cond.id)
            const met = cs?.met ?? false
            return (
              <div key={cond.id} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 10, color: met ? '#4caf8a' : 'rgba(232,244,255,0.45)', transition: 'color 0.3s' }}>
                <div style={{
                  width: 14, height: 14, borderRadius: '50%', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8,
                  background: met ? 'rgba(76,175,138,0.2)' : 'rgba(255,255,255,0.08)',
                  border: met ? '1px solid rgba(76,175,138,0.5)' : '1px solid rgba(255,255,255,0.15)',
                  color: met ? '#4caf8a' : 'transparent',
                }}>
                  {met ? '✓' : ''}
                </div>
                <span>
                  {cond.label}
                  {cond.sustain && !met && cs?.sustainPct != null && cs.sustainPct > 0
                    ? ` (${cs.sustainPct}%)`
                    : ''}
                </span>
              </div>
            )
          })}
        </div>

        {/* Progress bar */}
        <div style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: 'rgba(232,244,255,0.45)', marginBottom: 4 }}>
            <span>달성률</span>
            <span>{progress}%</span>
          </div>
          <div style={{ height: 4, background: 'rgba(255,255,255,0.07)', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: 2,
              background: isComplete ? '#4caf8a' : '#ffd54f',
              width: `${progress}%`,
              transition: 'width 0.5s ease',
            }} />
          </div>
        </div>

        {/* Timer */}
        <div style={{
          fontFamily: '"Space Mono", monospace', fontSize: 10,
          color: isUrgent ? '#ef5350' : 'rgba(232,244,255,0.45)',
          marginTop: 8, textAlign: 'right',
          animation: isUrgent ? 'pdot 0.8s ease-in-out infinite' : 'none',
        }}>
          남은 시간: {Math.ceil(remainingSeconds)}초
        </div>
      </div>
    </div>
  )
}
