// 캘린더로 내보내기(.ics). 서버 없이 파일만 내려받는다. 지금 잡힌 다음 때만 담고 반복은 넣지 않는다 (결정 3)
import { addDays, effectiveDue, leaseAlerts, type DateStr, type Item, type Lead } from './model'
import type { HomeData } from '../../lib/home'

export interface IcsEvent {
  uid: string
  title: string
  date: DateStr
  lead: number
  note?: string
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
const compact = (d: DateStr) => d.replace(/-/g, '')

/** 종일 일정의 알람 시각: 알림 날 오전 9시. (종일 일정의 기준은 그날 0시) */
export function alarmTrigger(lead: number): string {
  return lead <= 0 ? 'PT9H' : `-P${lead - 1}DT15H`
}

export function buildIcs(events: IcsEvent[], now: Date = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//bom//care//KO', 'CALSCALE:GREGORIAN']
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${esc(e.uid)}@bom`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(e.date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(e.date, 1))}`,
      `SUMMARY:${esc(e.title)}`,
    )
    if (e.note) lines.push(`DESCRIPTION:${esc(e.note)}`)
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:${alarmTrigger(e.lead)}`, 'END:VALARM', 'END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n') + '\r\n'
}

/** 오늘 이후의 다음 때(켠 물건, 미루기 반영)와 만기 알림 날을 일정으로. 쓰는 철 밖의 물건도 다음 철의 첫날로 담긴다 */
export function careEvents(items: Item[], home: Pick<HomeData, 'expiry' | 'contract'>, today: DateStr): IcsEvent[] {
  const out: IcsEvent[] = []
  for (const it of items) {
    if (!it.on) continue
    const date = effectiveDue(it, today)
    if (!date || date < today) continue
    out.push({ uid: `item-${it.id}-${date}`, title: it.name, date, lead: it.lead as Lead, note: '관리 · 했음을 누르면 다음 때가 바뀌니 그때 다시 내보내기' })
  }
  if (home.expiry && home.contract !== 'own') {
    for (const l of leaseAlerts(home.expiry)) {
      if (l.alert >= today && home.expiry >= today) out.push({ uid: `${l.key}-${l.expiry}`, title: l.title, date: l.alert, lead: 0, note: `계약 만기일 ${l.expiry}` })
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}
