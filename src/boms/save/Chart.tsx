// 달별 막대. 흐름(항목 쌓기)과 항목 상세(한 항목)가 같이 쓴다.
// 색은 항목을 따라간다: 전기 = 강조색, 가스 = 잉크, 수도 = 옅은 회색, 관리비 = 빗금. 금액은 막대를 눌러 아래 줄에서 읽는다
import { useState, type CSSProperties, type ReactNode } from 'react'
import { scaleBars, ticks } from './calc'
import { monthLabel, monthNum, won, type Month } from './model'

export interface Col {
  month: Month
  /** 아래에서 위로 쌓는 조각. cls 는 save.css 의 k-* */
  segs: { cls: string; v: number }[]
  /** null 이면 빈 달 */
  total: number | null
}

/** 눈금 글자: 2.5만 · 5천 · 1억 */
export const wonShort = (v: number): string => (v >= 1e8 ? `${+(v / 1e8).toFixed(2)}억` : v >= 1e4 ? `${+(v / 1e4).toFixed(2)}만` : v >= 1e3 ? `${+(v / 1e3).toFixed(2)}천` : String(v))

const css = (o: Record<string, string>) => o as CSSProperties

export function Chart({ cols, title, now, refAt, refWord, read }: { cols: Col[]; title: string; now: Month; refAt?: { month: Month; v: number } | null; refWord?: string; read: (c: Col) => ReactNode }) {
  const [pick, setPick] = useState<Month | null>(null)
  const last = [...cols].reverse().find((c) => c.total !== null)
  const sel = cols.find((c) => c.month === pick) ?? last
  const marks = ticks(Math.max(0, refAt?.v ?? 0, ...cols.map((c) => c.total ?? 0)))
  const top = marks[marks.length - 1] ?? 0
  const h = scaleBars(cols.map((c) => c.total), top).heights
  if (!sel) return <div className="chart sv-none">최근 12달 기록 없음</div>
  return (
    <div className="chart">
      <div className="top">
        <span>{title}</span>
        <span>막대를 누르면 그 달 금액</span>
      </div>
      <div className={`plot${cols.length <= 4 ? ' few' : ''}`}>
        {marks.map((t) => (
          <i key={t} className="gl" style={css({ '--y': `${(t / top) * 100}%` })}>
            <span>{wonShort(t)}</span>
          </i>
        ))}
        {cols.map((c, i) => (
          <button key={c.month} type="button" className={`col${c === sel ? ' on' : ''}`} aria-pressed={c === sel} aria-label={`${monthLabel(c.month)} ${c.total === null ? '빈 달' : won(c.total)}`} onClick={() => setPick(c.month)}>
            <span className="area">
              {c.total === null ? (
                <s />
              ) : (
                <span className="bar" style={css({ '--h': `${h[i]}%`, '--n': String(c.segs.filter((s) => s.v > 0).length) })}>
                  {[...c.segs].reverse().map((s) => s.v > 0 && <u key={s.cls} className={s.cls} style={{ flexGrow: s.v }} />)}
                </span>
              )}
              {refAt?.month === c.month && top > 0 && <em style={css({ '--y': `${(refAt.v / top) * 100}%` })} />}
            </span>
            <span className={`mo${c.month === now ? ' now' : ''}`}>{monthNum(c.month)}</span>
          </button>
        ))}
      </div>
      {refAt && refWord && (
        <p className="refl">
          <b />
          {refWord} {won(refAt.v)}
        </p>
      )}
      <div className="read" aria-live="polite">
        {read(sel)}
      </div>
    </div>
  )
}
