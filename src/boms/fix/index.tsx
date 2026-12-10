// 고장 봄 모듈: 증상 찾기 · 증상 카드(누가 내나) · 우리 집 설비 · 고친 기록 (BOM-IA 2-3, 3-2, 4)
import { Link } from '../../router'
import { useStoreVersion } from '../../lib/store'
import type { BomModule } from '../types'
import { symptoms } from './data'
import { Card } from './Card'
import { Eq } from './Eq'
import { Log } from './LogView'
import { Sy } from './Sy'
import { equipmentUsed, loadEquipment } from './equipment'
import { loadLog } from './log'
import './fx.css'

const CHIPS = ['toilet-clog', 'breaker-trip'].map((id) => symptoms.find((s) => s.id === id)!)

const used = () => loadLog().length > 0 || equipmentUsed(loadEquipment())

const mod: BomModule = {
  id: 'fix',
  routes: [
    { path: '/fix', Page: Sy },
    { path: '/fix/equipment', Page: Eq },
    { path: '/fix/log', Page: Log },
    { path: '/fix/:symptom', Page: Card },
  ],
  Block: ({ first }) => {
    useStoreVersion()
    if (first) return <div className="m">증상부터 고르기</div>
    return (
      <div className="m">
        <b>자주 찾는 증상</b>
        {/* 칩은 블록 전체 이동 대신 그 증상 카드로 바로 (구조 17) */}
        <div className="tags" onClick={(e) => e.stopPropagation()}>
          {CHIPS.map((s) => (
            <Link key={s.id} to={`/fix/${s.id}`} className="tag">
              {s.title}
            </Link>
          ))}
        </div>
      </div>
    )
  },
  // 고장 재점검은 관리의 직접 일(「고장에서」)로 들어가 관리 쪽 오늘 줄이 올린다
  today: () => [],
  used,
}

export default mod
