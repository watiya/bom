// 아끼기: 쓴 달 기준 기록, 지난달 · 작년 같은 달 비교, 누진 구간 위치(요금 계산은 안 함). 구조: BOM-IA 2-7 · 3-3
import { useEffect } from 'react'
import { navigate } from '../../router'
import { risers, monthSummary } from './calc'
import { Cut } from './Cut'
import { It } from './It'
import { Mon } from './Mon'
import { KIND_LABEL, activeKinds, isKind, won } from './model'
import { Tr } from './Tr'
import { hasBills, nowMonth, useSave } from './store'
import './save.css'
import type { BomModule } from '../types'

function KindPage({ params }: { params: Record<string, string> }) {
  const ok = isKind(params.kind)
  useEffect(() => {
    if (!ok) navigate('/save', true)
  }, [ok])
  return ok ? <It kind={params.kind as never} /> : null
}

function SaveBlock({ first }: { first: boolean }) {
  const st = useSave()
  const kinds = activeKinds(st.setup)
  const sum = monthSummary(st.bills, kinds, nowMonth())
  if (first || sum.count === 0) return <div className="m">이번 달 금액 넣기</div>
  const rise = risers(st.bills, kinds, nowMonth())[0]
  return (
    <div className="m">
      <b>이번 달 </b>
      {won(sum.total)}
      <br />
      넣은 항목 {sum.count}/{sum.of}
      {rise && (
        <>
          <br />
          {KIND_LABEL[rise.kind]} {rise.pct}% 높음
        </>
      )}
    </div>
  )
}

const save: BomModule = {
  id: 'save',
  routes: [
    { path: '/save', Page: Mon },
    { path: '/save/trend', Page: Tr },
    { path: '/save/cut', Page: Cut },
    { path: '/save/:kind', Page: KindPage },
  ],
  Block: SaveBlock,
  today: () => [],
  used: hasBills,
}

export default save
