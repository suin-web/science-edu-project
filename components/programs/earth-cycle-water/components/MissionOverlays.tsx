'use client'

interface MissionCompleteProps {
  icon: string
  title: string
  score: number
  elapsed: number
  stars: number
  science: string
  onNext: () => void
  onContinue: () => void
}

export function MissionComplete({ icon, title, score, elapsed, stars, science, onNext, onContinue }: MissionCompleteProps) {
  const starStr = '⭐'.repeat(stars) + '☆'.repeat(3 - stars)
  return (
    <Overlay>
      <div style={{ fontSize: 48, marginBottom: 12 }}>{icon}</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: '#e8f4ff', marginBottom: 6 }}>{title} 완료!</div>
      <div style={{ fontSize: 13, color: 'rgba(232,244,255,0.45)', lineHeight: 1.6, marginBottom: 6 }}>
        +{score}점 &nbsp;|&nbsp; 소요 시간: {Math.round(elapsed)}초
      </div>
      <div
        style={{
          fontSize: 12, color: 'rgba(79,195,247,0.8)',
          background: 'rgba(79,195,247,0.07)', borderRadius: 6,
          padding: '10px 14px', margin: '12px 0 16px', lineHeight: 1.6, textAlign: 'left',
        }}
        dangerouslySetInnerHTML={{ __html: science }}
      />
      <div style={{ fontSize: 22, letterSpacing: 4, marginBottom: 18 }}>{starStr}</div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
        <button onClick={onNext} style={btnStyle('#ffd54f', 'rgba(255,213,79,0.15)', 'rgba(255,213,79,0.3)')}>
          다음 미션 →
        </button>
        <button onClick={onContinue} style={btnStyle('rgba(232,244,255,0.45)', 'transparent', 'rgba(255,255,255,0.08)')}>
          계속 탐구
        </button>
      </div>
    </Overlay>
  )
}

interface MissionFailProps {
  metCount: number
  totalCount: number
  science: string
  onRetry: () => void
  onClose: () => void
}

export function MissionFail({ metCount, totalCount, science, onRetry, onClose }: MissionFailProps) {
  return (
    <Overlay>
      <div style={{ fontSize: 48, marginBottom: 12 }}>😓</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: '#ef9a9a', marginBottom: 6 }}>미션 실패</div>
      <div style={{ fontSize: 13, color: 'rgba(232,244,255,0.45)', lineHeight: 1.6, marginBottom: 6 }}>
        {totalCount}개 조건 중 {metCount}개 달성 — 시간 초과
      </div>
      <div
        style={{
          fontSize: 12, color: 'rgba(79,195,247,0.8)',
          background: 'rgba(79,195,247,0.07)', borderRadius: 6,
          padding: '10px 14px', margin: '12px 0 20px', lineHeight: 1.6, textAlign: 'left',
        }}
        dangerouslySetInnerHTML={{ __html: science }}
      />
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
        <button onClick={onRetry} style={btnStyle('#e8f4ff', '#4fc3f7', '#4fc3f7')}>
          다시 도전
        </button>
        <button onClick={onClose} style={btnStyle('rgba(232,244,255,0.45)', 'transparent', 'rgba(255,255,255,0.08)')}>
          자유 탐구
        </button>
      </div>
    </Overlay>
  )
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 50,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(7,13,24,0.75)', backdropFilter: 'blur(3px)',
    }}>
      <div style={{
        background: '#0a1628', border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 14, padding: '32px 36px', textAlign: 'center',
        maxWidth: 380, width: '90%',
        animation: 'mcIn 0.4s cubic-bezier(0.34,1.56,0.64,1)',
      }}>
        {children}
      </div>
    </div>
  )
}

function btnStyle(color: string, bg: string, border: string): React.CSSProperties {
  return {
    padding: '8px 16px', borderRadius: 6,
    fontFamily: 'Noto Sans KR, sans-serif', fontSize: 12, fontWeight: 500,
    cursor: 'pointer', border: `1px solid ${border}`,
    background: bg, color,
    transition: 'all 0.2s',
  }
}
