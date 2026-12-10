// ED 봄 편집: 켜기 · 끄기 · 순서(▲▼ 또는 손잡이 끌기) · 「여기까지 아래 탭」 경계 · 아래 탭 미리보기. 시안 common/ED.html
// 고치는 동안은 초안이고, 「완료」에서만 저장한다. 「뒤로」는 바꾸지 않고 닫는다 (결정 11)
import { useEffect, useRef, useState } from 'react'
import { navigate } from '../router'
import { Act, Btn, Dot, Empty, Icon, Screen, SubHeader, Tab, Toggle } from '../ui'
import { SERVICES, TAB_COUNT, hidden, move, enable, toggle, visible, type ServiceId, type ServicesState } from '../lib/services'
import { getServices, setServices } from '../lib/store'

const ROW_H = 66

export function Edit() {
  const [d, setD] = useState<ServicesState>(() => getServices())
  const drag = useRef<{ id: ServiceId; y: number } | null>(null)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const g = drag.current
      if (!g) return
      const dy = e.clientY - g.y
      if (Math.abs(dy) < ROW_H * 0.6) return
      const dir = dy > 0 ? 1 : -1
      g.y += dir * ROW_H
      setD((cur) => move(cur, g.id, dir))
    }
    const onUp = () => (drag.current = null)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [])

  const on = visible(d)
  const off = hidden(d)
  const lock = on.length === 1
  const done = () => {
    setServices({ ...getServices(), order: d.order, off: d.off })
    navigate('/')
  }

  return (
    <Screen noTab>
      <SubHeader back="뒤로" title="봄 편집" right={<Btn kind="ink" sm onClick={done}>완료</Btn>} />
      <div className="body ed">
        <p className="note">켠 봄만 메인에 표시. 위 네 개가 아래 탭에 들어감. 끌어서 순서 바꾸기</p>
        <div className="sec" style={{ marginTop: 4 }}>
          <h2>켠 봄 {on.length}</h2>
        </div>
        {on.map((id, i) => (
          <div key={id} className="er-w">
            {i === TAB_COUNT && !lock && <div className="divider">여기까지 아래 탭</div>}
            <div className={`er${lock ? ' lockrow' : ''}`}>
              <span className="grip" aria-label="끌기" onPointerDown={(e) => (drag.current = { id, y: e.clientY })} />
              <span className="no">{i + 1}</span>
              <Dot bom={id} />
              <div className="tx">
                <div className="t1">{SERVICES[id].name}</div>
                <div className={`t2${lock ? ' warn' : ''}`}>{lock ? '마지막 봄은 끌 수 없음' : SERVICES[id].desc}</div>
              </div>
              <div className="ud">
                <button type="button" aria-label="위로" disabled={i === 0} onClick={() => setD(move(d, id, -1))}>
                  <Icon name="up" />
                </button>
                <button type="button" aria-label="아래로" disabled={i === on.length - 1} onClick={() => setD(move(d, id, 1))}>
                  <Icon name="down" />
                </button>
              </div>
              <Toggle on lock={lock} label={`${SERVICES[id].name} 켜기`} onChange={() => setD(toggle(d, id))} />
            </div>
          </div>
        ))}
        <div className="sec">
          <h2>숨긴 봄 {off.length || ''}</h2>
        </div>
        {off.length ? (
          off.map((id) => (
            <div key={id} className="er off">
              <Dot bom={id} off />
              <div className="tx" style={{ marginLeft: 6 }}>
                <div className="t1">{SERVICES[id].name}</div>
              </div>
              <Act onClick={() => setD(enable(d, id))}>다시 켜기</Act>
            </div>
          ))
        ) : (
          <Empty line title="숨긴 봄 없음" />
        )}
        <div className="sec" style={{ marginBottom: 8 }}>
          <h2 style={{ fontSize: 14, color: 'var(--sub)' }}>아래 탭 미리보기</h2>
        </div>
        <Tab keys={on.slice(0, TAB_COUNT)} active="main" preview />
      </div>
    </Screen>
  )
}
