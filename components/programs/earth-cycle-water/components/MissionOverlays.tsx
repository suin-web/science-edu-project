'use client'

import { useState } from 'react'
import type { MissionQuiz, MissionSummary } from '../lib/missions'

// ── 미션 완료 오버레이 ──────────────────────────────────────────────────────
interface MissionCompleteProps {
  icon: string; title: string; score: number; elapsed: number
  stars: number; science: string; summary: MissionSummary
  baseReward?: number; timeBonusScore?: number; starBonusScore?: number
  onNext: () => void; onContinue: () => void
}

export function MissionComplete({ icon, title, score, elapsed, stars, science, summary, baseReward, timeBonusScore, starBonusScore, onNext, onContinue }: MissionCompleteProps) {
  const starStr = '⭐'.repeat(stars) + '☆'.repeat(3 - stars)
  return (
    <Overlay>
      <div style={{ fontSize: 44, marginBottom: 8 }}>{icon}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: '#e8f4ff', marginBottom: 4 }}>{title} 완료!</div>
      {/* 점수 분해 */}
      <div style={{ display:'flex', gap:6, justifyContent:'center', marginBottom:14, flexWrap:'wrap' }}>
        {baseReward != null && (
          <span style={{ fontSize:11, background:'rgba(79,195,247,0.12)', border:'1px solid rgba(79,195,247,0.25)', borderRadius:5, padding:'2px 8px', color:'#7ec8e3' }}>
            기본 +{baseReward}
          </span>
        )}
        {timeBonusScore != null && timeBonusScore > 0 && (
          <span style={{ fontSize:11, background:'rgba(76,175,138,0.12)', border:'1px solid rgba(76,175,138,0.25)', borderRadius:5, padding:'2px 8px', color:'#4caf8a' }}>
            빠른 클리어 +{timeBonusScore}
          </span>
        )}
        {starBonusScore != null && starBonusScore > 0 && (
          <span style={{ fontSize:11, background:'rgba(255,213,79,0.12)', border:'1px solid rgba(255,213,79,0.25)', borderRadius:5, padding:'2px 8px', color:'#ffd54f' }}>
            별 보너스 +{starBonusScore}
          </span>
        )}
      </div>
      <div style={{ fontSize:15, fontWeight:700, color:'#ffd54f', marginBottom:14 }}>총 +{score}점 &nbsp;|&nbsp; {Math.round(elapsed)}초</div>

      {/* 인과 요약 체인 */}
      <div style={{
        background: 'rgba(79,195,247,0.06)', border: '1px solid rgba(79,195,247,0.18)',
        borderRadius: 10, padding: '12px 14px', marginBottom: 12, textAlign: 'left',
      }}>
        <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(79,195,247,0.6)', marginBottom: 10 }}>
          내가 만든 순환
        </div>
        {/* 체인 화살표 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
          {summary.chain.map((step, i) => (
            <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{
                fontSize: 10, fontWeight: 600, color: '#4fc3f7',
                background: 'rgba(79,195,247,0.12)', borderRadius: 4,
                padding: '2px 7px', whiteSpace: 'nowrap',
              }}>{step}</span>
              {i < summary.chain.length - 1 && (
                <span style={{ fontSize: 11, color: 'rgba(79,195,247,0.4)' }}>→</span>
              )}
            </span>
          ))}
        </div>
        {/* 핵심 정리 */}
        <div style={{
          fontSize: 11, color: '#e8f4ff', lineHeight: 1.5,
          borderLeft: '2px solid rgba(79,195,247,0.35)', paddingLeft: 8,
        }}>
          {summary.insight}
        </div>
      </div>

      {/* 과학 해설 */}
      <div
        style={{
          fontSize: 11, color: 'rgba(79,195,247,0.75)',
          background: 'rgba(79,195,247,0.05)', borderRadius: 6,
          padding: '8px 12px', marginBottom: 12, lineHeight: 1.6, textAlign: 'left',
        }}
        dangerouslySetInnerHTML={{ __html: science }}
      />

      <div style={{ fontSize: 20, letterSpacing: 4, marginBottom: 16 }}>{starStr}</div>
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

// ── 미션 실패 오버레이 ──────────────────────────────────────────────────────
interface MissionFailProps {
  metCount: number; totalCount: number; science: string
  onRetry: () => void; onClose: () => void
}

export function MissionFail({ metCount, totalCount, science, onRetry, onClose }: MissionFailProps) {
  return (
    <Overlay>
      <div style={{ fontSize: 44, marginBottom: 8 }}>😓</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: '#ef9a9a', marginBottom: 4 }}>미션 실패</div>
      <div style={{ fontSize: 12, color: 'rgba(232,244,255,0.45)', marginBottom: 14 }}>
        {totalCount}개 조건 중 {metCount}개 달성 — 시간 초과
      </div>
      <div
        style={{
          fontSize: 11, color: 'rgba(79,195,247,0.75)',
          background: 'rgba(79,195,247,0.05)', borderRadius: 6,
          padding: '8px 12px', marginBottom: 18, lineHeight: 1.6, textAlign: 'left',
        }}
        dangerouslySetInnerHTML={{ __html: science }}
      />
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
        <button onClick={onRetry} style={btnStyle('#e8f4ff', '#4fc3f7', '#4fc3f7')}>다시 도전</button>
        <button onClick={onClose} style={btnStyle('rgba(232,244,255,0.45)', 'transparent', 'rgba(255,255,255,0.08)')}>자유 탐구</button>
      </div>
    </Overlay>
  )
}

// ── 미션 중간 퀴즈 오버레이 ────────────────────────────────────────────────
interface MissionQuizOverlayProps {
  quiz: MissionQuiz
  onDone: () => void   // 정오 관계없이 확인 후 닫기
}

export function MissionQuizOverlay({ quiz, onDone }: MissionQuizOverlayProps) {
  const [selected, setSelected] = useState<number | null>(null)
  const answered = selected !== null
  const isCorrect = selected === quiz.correctIndex

  return (
    <Overlay zIndex={55}>
      {/* 헤더 */}
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        background: 'rgba(255,213,79,0.12)', border: '1px solid rgba(255,213,79,0.28)',
        borderRadius: 20, padding: '3px 12px', marginBottom: 14,
        fontSize: 10, fontWeight: 700, color: '#ffd54f', letterSpacing: '0.1em',
      }}>
        ❓ 잠깐, 생각해보세요!
      </div>

      <div style={{ fontSize: 14, fontWeight: 600, color: '#e8f4ff', lineHeight: 1.5, marginBottom: 16 }}>
        {quiz.question}
      </div>

      {/* 선택지 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14, textAlign: 'left' }}>
        {quiz.options.map((opt, i) => {
          let bg = 'rgba(255,255,255,0.04)'
          let border = 'rgba(255,255,255,0.10)'
          let color = 'rgba(232,244,255,0.80)'
          if (answered) {
            if (i === quiz.correctIndex) { bg = 'rgba(76,175,138,0.18)'; border = 'rgba(76,175,138,0.55)'; color = '#4caf8a' }
            else if (i === selected) { bg = 'rgba(239,83,80,0.15)'; border = 'rgba(239,83,80,0.45)'; color = '#ef9a9a' }
          } else if (selected === i) {
            bg = 'rgba(79,195,247,0.12)'; border = 'rgba(79,195,247,0.40)'
          }
          return (
            <button
              key={i}
              onClick={() => !answered && setSelected(i)}
              style={{
                background: bg, border: `1px solid ${border}`, borderRadius: 8,
                padding: '9px 12px', fontSize: 12, color, textAlign: 'left',
                cursor: answered ? 'default' : 'pointer', transition: 'all 0.2s',
                display: 'flex', alignItems: 'flex-start', gap: 8,
              }}
            >
              <span style={{
                flexShrink: 0, width: 18, height: 18, borderRadius: '50%',
                background: answered && i === quiz.correctIndex
                  ? 'rgba(76,175,138,0.35)'
                  : answered && i === selected
                  ? 'rgba(239,83,80,0.30)'
                  : 'rgba(255,255,255,0.08)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 9, fontWeight: 700,
                color: answered && i === quiz.correctIndex ? '#4caf8a' : answered && i === selected ? '#ef5350' : 'rgba(232,244,255,0.4)',
              }}>
                {answered && i === quiz.correctIndex ? '✓' : answered && i === selected ? '✕' : String.fromCharCode(65 + i)}
              </span>
              {opt}
            </button>
          )
        })}
      </div>

      {/* 해설 (답 선택 후) */}
      {answered && (
        <div style={{
          background: isCorrect ? 'rgba(76,175,138,0.08)' : 'rgba(79,195,247,0.06)',
          border: `1px solid ${isCorrect ? 'rgba(76,175,138,0.25)' : 'rgba(79,195,247,0.18)'}`,
          borderRadius: 8, padding: '10px 12px', marginBottom: 14, textAlign: 'left',
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: isCorrect ? '#4caf8a' : '#4fc3f7', marginBottom: 5 }}>
            {isCorrect ? '✓ 정확해요!' : '💡 이렇게 생각해보세요'}
          </div>
          <div style={{ fontSize: 11, color: 'rgba(232,244,255,0.80)', lineHeight: 1.6 }}>
            {quiz.explanation}
          </div>
        </div>
      )}

      <button
        onClick={answered ? onDone : () => selected !== null && onDone()}
        disabled={!answered}
        style={{
          ...btnStyle('#e8f4ff', answered ? '#4fc3f7' : 'rgba(255,255,255,0.05)', answered ? '#4fc3f7' : 'rgba(255,255,255,0.08)'),
          opacity: answered ? 1 : 0.45, cursor: answered ? 'pointer' : 'not-allowed', width: '100%',
        }}
      >
        {answered ? '미션 계속하기 →' : '선택지를 골라주세요'}
      </button>
    </Overlay>
  )
}

// ── 공용 ─────────────────────────────────────────────────────────────────────
function Overlay({ children, zIndex = 50 }: { children: React.ReactNode; zIndex?: number }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(7,13,24,0.78)', backdropFilter: 'blur(4px)',
    }}>
      <div style={{
        background: '#0a1628', border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 14, padding: '26px 30px', textAlign: 'center',
        maxWidth: 420, width: '92%',
        animation: 'mcIn 0.4s cubic-bezier(0.34,1.56,0.64,1)',
        maxHeight: '85vh', overflowY: 'auto',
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
    background: bg, color, transition: 'all 0.2s',
  }
}
