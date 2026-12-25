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

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
const compact = (d: DateStr) => d.replace(/-/g, '')

const bytes = new TextEncoder()
/** 한 줄은 줄바꿈을 빼고 75옥텟까지. 넘으면 CRLF + 빈칸으로 접는다(RFC 5545 3.1). 한글 한 글자는 쪼개지 않는다 */
export function fold(line: string): string {
  let out = ''
  let used = 0
  for (const ch of line) {
    const n = bytes.encode(ch).length
    if (used + n > 75) {
      out += '\r\n '
      used = 1
    }
    out += ch
    used += n
  }
  return out
}

/** 종일 일정의 알람 시각: 알림 날 오전 9시. (종일 일정의 기준은 그날 0시) */
export function alarmTrigger(lead: number): string {
  return lead <= 0 ? 'PT9H' : `-P${lead - 1}DT15H`
}

export function buildIcs(events: IcsEvent[], now: Date = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
  // 같은 물건을 다시 내보내면 UID 가 같다. 나중 것이 새 판임을 알리는 번호(RFC 5545 3.8.7.4)
  const seq = Math.floor(now.getTime() / 60000)
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//bom//care//KO', 'CALSCALE:GREGORIAN']
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${esc(e.uid)}@bom`,
      `DTSTAMP:${stamp}`,
      `SEQUENCE:${seq}`,
      `DTSTART;VALUE=DATE:${compact(e.date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(e.date, 1))}`,
      `SUMMARY:${esc(e.title)}`,
    )
    if (e.note) lines.push(`DESCRIPTION:${esc(e.note)}`)
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:${alarmTrigger(e.lead)}`, 'END:VALARM', 'END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

/** 오늘 이후의 다음 때(켠 물건, 미루기 반영)와 만기 알림 날을 일정으로. 쓰는 철 밖의 물건도 다음 철의 첫날로 담긴다 */
export function careEvents(items: Item[], home: Pick<HomeData, 'expiry' | 'contract'>, today: DateStr): IcsEvent[] {
  const out: IcsEvent[] = []
  for (const it of items) {
    if (!it.on) continue
    const date = effectiveDue(it, today)
    if (!date || date < today) continue
    out.push({ uid: `item-${it.id}`, title: it.name, date, lead: it.lead as Lead, note: '관리 · 했음을 누르면 다음 때가 바뀌니 그때 다시 내보내기' })
  }
  if (home.expiry && home.contract !== 'own') {
    for (const l of leaseAlerts(home.expiry)) {
      if (l.alert >= today && home.expiry >= today) out.push({ uid: `${l.key}-${l.expiry}`, title: l.title, date: l.alert, lead: 0, note: `계약 만기일 ${l.expiry}` })
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}
