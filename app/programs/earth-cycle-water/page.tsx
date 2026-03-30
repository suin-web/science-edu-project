import type { Metadata } from 'next'
import EarthSystemSimulator from '@/components/programs/earth-cycle-water/EarthSystemSimulator'

export const metadata: Metadata = {
  title: '지구시스템 순환 시뮬레이터',
  description: '물의 순환을 직접 조작하며 지권·수권·기권의 상호작용을 체험하는 교육용 시뮬레이터',
}

export default function EarthSystemPage() {
  return <EarthSystemSimulator />
}
