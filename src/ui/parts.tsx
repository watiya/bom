// 봄 부품. 시안 _kit/kit.js 의 마크업을 그대로 React 로 옮김 (클래스는 ui.css)
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { Link, catchBack, goBack, navigate } from '../router'
import { useSlidePill, type PillOpts } from '../lib/pill'
import { APP_NAME, SERVICES, type ServiceId } from '../lib/services'
import { Icon } from './Icon'

/** 봄 색 점 · 아이콘용 CSS 변수 */
export const dotVar = (id: ServiceId): CSSProperties => ({ ['--c' as string]: `var(--c-${SERVICES[id].short})` })
export const inkVar = (id: ServiceId) => `var(--ink-${SERVICES[id].short})`

export const Dot = ({ bom, off }: { bom: ServiceId; off?: boolean }) => <i className={`dot${off ? ' off' : ''}`} style={dotVar(bom)} />

/** 값이 아직 없는 자리. 지어낸 값 대신 점선 밑줄 */
export const Ph = ({ children = '값 자리' }: { children?: ReactNode }) => <span className="ph">{children}</span>

function Face() {
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="#171717" />
      <ellipse cx="11.2" cy="14" rx="2" ry="2.5" fill="#fff" />
      <ellipse cx="20.8" cy="14" rx="2" ry="2.5" fill="#fff" />
      <path d="M12.5 19.6q3.5 3.2 7 0" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  )
}

/** 로고 글자 「살아봄」. 구글 글꼴을 받지 않도록 Jua(OFL) 윤곽만 옮김 */
const Word = () => (
  <svg className="word" height="25" width="73" viewBox="-0.5 -79 242.4 83.2" aria-hidden="true">
    <path fill="currentColor" d="M65.9 -4.6Q67.4 -4.5 68.7 -3.9Q69.9 -3.2 70.4 -1.6Q71.5 2 67.8 3.4Q66.6 3.9 65.4 4Q64.1 4.1 63 4.1H16.5Q14.5 4.1 12.4 4.1Q10.2 4.1 8 4Q5.9 3.9 4.5 2.5Q3.1 1.1 2.9 -1.2Q2.7 -2.9 2.7 -5Q2.6 -7 2.6 -8.4V-9.3Q2.5 -10.4 2.7 -11.9Q2.8 -13.4 3.7 -14.5Q5 -15.9 7.4 -16.3Q9.7 -16.7 11.9 -16.7H14Q14.4 -16.7 14.8 -16.6Q15.1 -16.6 15.4 -16.6H58.9V-20.9H14.4Q13.9 -20.9 13.3 -21Q12.7 -21 12.2 -20.9H9.7Q8.7 -20.9 7.9 -20.9Q7.1 -20.9 6.3 -21.1Q5.5 -21.3 4.8 -21.5Q4 -21.7 3.5 -22.5Q2.2 -24.5 2.8 -26.8Q3.1 -27.6 3.7 -28.1Q4.3 -28.5 5.1 -28.8Q5.9 -29.1 6.7 -29.2Q7.4 -29.4 8 -29.5Q8.8 -29.6 9.6 -29.7Q10.3 -29.7 11.2 -29.7H12.9Q13.4 -29.7 13.8 -29.7Q14.2 -29.6 14.7 -29.6H59.9Q65 -29.6 67.7 -28.1Q70.4 -26.5 70.4 -23V-15.2Q70.4 -13.8 69.8 -12.5Q69.2 -11.2 67.6 -10.2Q66.2 -9.4 64.9 -9.4Q63.6 -9.3 62.4 -9.3H14.9V-4.6ZM2 -36.1Q0.6 -36.7 0 -38.4Q-0.8 -40.4 -0.2 -42.4Q0.3 -44.4 1.5 -46.2Q2.7 -48 4.2 -49.6Q5.8 -51.2 6.9 -52.6Q8.6 -54.7 10.3 -56.8Q12 -58.9 13.7 -61.1Q14.3 -61.9 15.1 -62.8Q15.9 -63.7 16.7 -64.7Q17.4 -65.7 17.9 -66.7Q18.4 -67.7 18.5 -68.8Q18.6 -70.5 18.7 -72.2Q18.8 -73.8 19.3 -75.2Q19.8 -76.5 21 -77.3Q22.1 -78.1 24.3 -78.1Q25.9 -78.1 27.4 -77.8Q28.9 -77.4 29.6 -75.8Q30.3 -74 30.1 -71.8Q29.8 -69.7 30.4 -67.8Q30.9 -66.1 32.1 -64.9Q33.3 -63.6 34.1 -62.2Q35.8 -59.1 38.1 -56.7Q40.4 -54.3 42.4 -51.5Q44 -49.4 45.5 -47.2Q46.9 -44.9 47.4 -42.3Q47.9 -40.1 47 -38.5Q46 -37 44.4 -36.3Q42.8 -35.6 40.9 -35.9Q39 -36.1 37.6 -37.5Q33.9 -41.3 30.9 -45.4Q27.8 -49.4 24.6 -53.6Q24.6 -53.6 23.7 -52.7Q22.8 -51.7 21.4 -50.2Q20 -48.8 18.4 -47.1Q16.8 -45.3 15.4 -43.7Q14 -42.1 12.9 -41Q11.8 -39.8 11.6 -39.5Q10.5 -38.2 9.3 -37.2Q8.1 -36.2 6.4 -35.8Q5.3 -35.6 4.2 -35.6Q3 -35.6 2 -36.1ZM69.9 -48V-39.9Q69.9 -37.3 68.4 -35.4Q66.9 -33.4 63.8 -33.4Q62.1 -33.4 61 -34.1Q59 -35.3 58.5 -37.1Q57.9 -38.8 57.9 -39.6V-69.5Q57.8 -69.9 58 -71.7Q58.2 -73.5 58.8 -74.7Q59.8 -76.8 62.8 -77.1Q66.5 -77.6 68.3 -75.6Q68.9 -74.8 69.2 -74Q69.4 -73.3 69.6 -72.5Q69.9 -71.6 70 -69.9Q70 -68.2 69.9 -67.2V-59.1Q70.3 -59.1 71.4 -59Q72.5 -59 73.7 -59Q74.9 -58.9 76 -58.8Q77.1 -58.7 77.6 -58.6Q79.6 -58.2 80.4 -57.5Q81.2 -56.7 81.4 -55.6Q81.7 -54.5 81.7 -53Q81.7 -51.6 81.1 -50.6Q79.9 -48.6 77.5 -48.4Q75.1 -48.1 72.2 -48ZM107.9 -77.2Q109.2 -77.2 110.4 -77.1Q111.6 -77 112.8 -76.8Q116.6 -76.2 119.5 -73.3Q121.9 -70.7 123.4 -67.3Q124.9 -64 125.8 -60.3Q126.6 -56.6 126.9 -52.8Q127.2 -48.9 127.4 -45.3Q127.6 -40.7 127.5 -36.1Q127.5 -31.5 127 -27Q126.5 -22.3 125.5 -17.6Q124.6 -12.8 122.1 -9Q120 -5.8 117 -3.8Q114.1 -1.7 110.7 -1Q107.6 -0.4 104.4 -0.8Q101.2 -1.2 98.3 -2.9Q95.6 -4.5 93.9 -6.9Q92.3 -9.3 90.9 -12.5Q88.9 -17.3 88.6 -22.4Q88.2 -26.6 88.1 -30.8Q87.9 -35 87.9 -39.2Q87.9 -44.8 88.5 -50.4Q88.7 -52.7 88.9 -55Q89.1 -57.2 89.5 -59.4Q89.9 -61.2 90.2 -62.8Q90.5 -64.4 91.3 -66.1Q92.1 -67.8 93 -69.3Q94 -70.8 95.3 -72Q99.5 -76.2 105.4 -77Q106 -77.1 106.7 -77.1Q107.3 -77.1 107.9 -77.2ZM157.9 -46.5Q158.4 -46.5 158.9 -46.4Q159.3 -46.3 159.8 -46.3Q160.3 -46.2 160.9 -46.2Q161.5 -46.1 162.1 -46Q163.2 -45.8 164.3 -45.2Q165.4 -44.7 165.9 -43.6Q166.6 -42.5 166.6 -41Q166.6 -40.2 166.6 -39.6Q166.5 -38.9 166.3 -38.1Q166.1 -37.3 165.9 -36.4Q165.6 -35.5 164.9 -35Q163.5 -34 162.2 -33.7Q160.6 -33.5 158.3 -33.6Q156 -33.7 154.4 -33.6Q154.3 -33.6 154.2 -33.5H154.1L154 -33.4V-33.1Q154 -31.9 154 -30.2Q154 -28.5 154 -26.8Q154 -25 154 -23.4Q154 -21.7 154 -20.4Q154.2 -15.2 154 -10.2V-8.8Q154 -7.5 153.9 -6Q153.9 -4.4 153.7 -2.9Q153.5 -1.4 153 -0.1Q152.5 1.3 151.6 2.2Q150.4 3.6 148.4 3.6Q148.4 3.6 148.2 3.5Q145.8 3.4 144.4 2.1Q142.9 0.8 142.2 -1.1Q141.4 -3 141.2 -5.1Q141 -7.1 141 -8.7V-68.1Q141 -68.2 141 -69.1Q141 -69.9 141.2 -71.1Q141.4 -72.2 141.9 -73.5Q142.3 -74.7 143.1 -75.5Q143.8 -76.2 145.2 -76.6Q146.5 -76.9 147.6 -76.9Q149.8 -76.9 151.3 -75.4Q152.7 -74 152.9 -72.5Q153.2 -70.9 153.4 -69.2Q153.5 -68.8 153.5 -68Q153.7 -66.3 153.8 -64.5Q153.8 -62.7 153.9 -60.9Q153.9 -59.8 153.9 -58.8Q154 -57.7 154 -56.6Q153.9 -56 153.9 -55.5Q154 -54.9 154 -54.4V-48.9Q154 -48.4 154 -47.8Q154 -47.2 154.2 -46.7Q154.2 -46.6 155.2 -46.6Q156.2 -46.6 156.3 -46.6Q157.2 -46.4 157.7 -46.5ZM107.6 -14.3Q109.5 -14.3 111.3 -15.5Q113 -16.7 113.7 -18.7Q114.4 -20.7 114.9 -23.1Q115.7 -27.7 115.8 -32.9Q115.9 -38.1 115.7 -42.9Q115.7 -44.8 115.6 -47Q115.5 -49.1 115.2 -51.2Q115 -53.3 114.5 -55.2Q114 -57.2 113.1 -58.7Q112.1 -60.4 110.7 -61.3Q109.3 -62.2 107.7 -62Q106 -61.8 104.5 -60.8Q103.1 -59.8 102.2 -57.8L101.3 -55.7Q100.7 -53.8 100.4 -51.8Q100.1 -49.7 99.9 -47.7Q99.7 -45.7 99.6 -43.6Q99.5 -41.5 99.5 -39.5Q99.6 -37.5 99.4 -35.6Q99.3 -33.7 99.5 -31.7Q99.7 -29.1 100.1 -26.1Q100.4 -23.1 101.2 -20.5Q102.1 -17.8 103.6 -16.1Q105.1 -14.3 107.6 -14.3ZM233.3 -41.1Q235 -41 236.8 -40.6Q238.5 -40.2 239.9 -39.1Q241.3 -38 241.3 -36Q241.3 -35 241 -33.8Q240.6 -32.6 240 -32.1Q239.2 -31.3 237.9 -31Q236.7 -30.6 235.5 -30.5Q234.3 -30.3 233.5 -30.3Q232.6 -30.3 232.5 -30.3L179.2 -30.2Q176.9 -30.1 174.4 -30.2Q172 -30.3 170.3 -31.7Q168 -33.4 168 -35.6Q168 -37 168.9 -38.5Q169.9 -39.9 171.5 -40.4Q173.6 -41.1 175.8 -41Q178 -41 180.3 -41.1Q182.7 -41.2 184.4 -41.2Q186.2 -41.2 187.8 -41.2Q189.5 -41.2 191.3 -41.2Q193.1 -41.1 195.6 -41.1V-45.9Q194.8 -45.8 193.9 -45.8Q193.1 -45.8 192.3 -45.8Q187.5 -45.9 182.8 -45.8Q180.7 -45.8 178.6 -46.1Q176.4 -46.4 174.7 -47.7Q173.6 -48.6 172.9 -50Q172.3 -51.3 172 -52.7Q171.7 -54 171.6 -55Q171.5 -56 171.5 -56.1V-72.1Q171.5 -74 172.4 -75.8Q173.4 -77.7 175.6 -78Q176.6 -78.1 177.8 -78Q179 -77.8 180.1 -77.4Q181.1 -76.9 181.8 -76.1Q182.6 -75.2 182.8 -74Q183 -73.1 182.8 -72Q182.7 -70.8 183.1 -69.9Q183.3 -69.4 184.1 -69.5Q184.9 -69.5 185.4 -69.4Q187.7 -69.2 190.1 -69.3Q192.4 -69.5 194.8 -69.5H222.4Q223.3 -69.5 223.8 -69.4Q224.9 -69.3 225.4 -69.4Q225.9 -69.5 226.9 -69.7Q227.1 -70.5 227.1 -71.3Q227.1 -72.1 227.1 -72.9Q227.2 -74.7 227.9 -76.2Q228.6 -77.6 230.4 -78Q233.9 -78.7 236 -77.5Q238.1 -76.3 238 -72.7Q237.9 -68.2 238.1 -62.9Q238.2 -57.6 237.8 -53Q237.6 -51.6 237.2 -50.7Q236.8 -49.8 236 -48.6Q235.2 -47.5 233.9 -47Q232.6 -46.4 231.1 -46.2Q229.6 -46 228.1 -46Q226.6 -46 225.4 -46Q223.8 -45.9 222.7 -45.9Q221.5 -45.9 220.5 -45.9Q219.5 -45.9 218.3 -46Q217.2 -46 215.6 -46Q213.9 -46 212.5 -46Q211.1 -45.9 209.7 -45.9Q209.8 -44.8 209.8 -43.5Q209.8 -42.2 209.8 -41.1Q212.6 -41.1 215.8 -41.2Q219 -41.2 222.2 -41.2Q225.4 -41.2 228.3 -41.2Q231.2 -41.2 233.3 -41.1ZM173 1.8Q172.9 1.8 172.7 1.6Q171.7 0.8 171.3 -0.6Q171 -2 171 -3.1Q170.9 -4.9 170.8 -6.7Q170.6 -8.5 170.6 -10.2Q170.6 -12.8 170.6 -14.9Q170.6 -17 171.1 -19.5Q171.4 -21.1 172.1 -22.1Q172.8 -23 174.3 -23.6Q177.1 -24.7 179.9 -24.7H227Q228.9 -24.6 230.9 -24.4Q232.9 -24.2 234.7 -23.4Q236.7 -22.6 237.3 -21.2Q238 -19.7 238.2 -17.7Q238.3 -16 238.4 -13.8Q238.4 -11.6 238.3 -9.4Q238.2 -7.1 238 -4.9Q237.8 -2.7 237.3 -0.9Q237 0.2 236.6 1.1Q236.2 1.9 235 2.3Q233.9 2.7 232.8 2.8Q231.6 2.9 230.5 2.9L178.4 2.7Q177.1 2.6 175.6 2.6Q174.1 2.6 173 1.8ZM182.5 -9.6Q182.5 -9.1 182.6 -8.6Q182.6 -8.1 182.9 -7.9Q183.1 -7.7 183.6 -7.7Q184 -7.6 184.5 -7.6Q185 -7.6 185.7 -7.7H217Q218.4 -7.6 219.7 -7.5Q220.8 -7.4 222 -7.4Q223.2 -7.4 224.2 -7.6Q225.2 -7.7 225.4 -8.2Q225.6 -8.7 225.7 -9.6Q225.8 -10.4 225.8 -11.4Q225.8 -12.5 225.2 -13.3Q224.5 -14.1 223.2 -14.2Q222 -14.2 221 -14.1H193.2Q191 -14.3 188.9 -14.2Q186.8 -14.2 184.6 -14.1Q183.8 -14.1 183.4 -14.1Q182.9 -14 182.7 -13.1Q182.5 -12.4 182.5 -11.8Q182.5 -11.1 182.5 -10.5Q182.6 -10.3 182.6 -10.1Q182.5 -9.9 182.5 -9.6ZM183.1 -56.7Q183.3 -55.8 184.1 -55.5Q184.8 -55.1 185.8 -55Q186.7 -54.9 187.7 -55Q188.7 -55 189.3 -55Q192.1 -55 194.8 -55Q197.6 -54.9 200.3 -54.9Q202.2 -54.9 203.6 -54.9Q205 -54.9 206.3 -54.9Q207.7 -54.9 209.1 -55Q210.6 -55 212.5 -55Q213.5 -55.1 214.5 -55Q215.5 -55 216.6 -55Q217.4 -55 218.2 -55.1Q218.9 -55.2 219.7 -55.1Q220.5 -54.9 221.3 -55Q222.2 -55 223 -55Q223.5 -54.9 224.2 -54.9Q224.9 -54.8 225.5 -54.9Q226.1 -54.9 226.5 -55.3Q226.9 -55.7 226.9 -56.5Q226.9 -57.3 227 -57.9Q227.1 -58.5 226.5 -59.2Q225.7 -60 224.8 -60.1Q223.9 -60.2 222.9 -60.1H207.9Q207.6 -60.1 205.3 -60.1Q203 -60.1 200.3 -60.2Q197.6 -60.2 195.3 -60.2Q193 -60.2 192.7 -60.2Q191.8 -60.2 190.1 -60.4Q188.4 -60.5 186.8 -60.4Q185.2 -60.3 184.1 -59.7Q182.9 -59.1 182.9 -57.6Q182.9 -57.1 182.9 -57Q183 -57 183.1 -56.7Z" />
  </svg>
)

/** 로고(얼굴 + 이름). 메인 머리와 받은 정산 화면이 같이 씀 */
export const Logo = () => (
  <div className="logo" role="img" aria-label={APP_NAME}>
    <Face />
    <Word />
  </div>
)

/** 메인 머리줄: 로고 + 「우리 집」. 우리 집 입구는 메인에만 */
export function Header() {
  return (
    <header className="hd">
      <Logo />
      <Link to="/home" className="home">
        <Icon name="home" />
        우리 집
      </Link>
    </header>
  )
}

/** 봄 화면 머리줄: 왼쪽 「‹ 메인」 또는 「‹ 뒤로」, 가운데 이름, 오른쪽 칩 · 단추 */
export function SubHeader({ back = '메인', backTo, title, icon, right }: { back?: string; backTo?: string; title: string; icon?: ServiceId; right?: ReactNode }) {
  const to = backTo ?? (back === '메인' ? '/' : null)
  return (
    <header className="hd sub">
      {to ? (
        <Link to={to} className="hb">
          <Icon name="back" />
          {back}
        </Link>
      ) : (
        <button type="button" className="hb" onClick={() => goBack()}>
          <Icon name="back" />
          {back}
        </button>
      )}
      <div className="ttl">
        {icon && <Icon name={SERVICES[icon].short} />}
        <span title={title}>{title}</span>
      </div>
      <div className="hr">{right}</div>
    </header>
  )
}

const TAB_PILL: PillOpts = { wide: 1, edge: 6 }
const tabMemo = { v: null as number | null }

/** 하단 탭: 메인 + 켠 봄 앞 4개. active = 'main' | 봄 | null(탭 밖, 알약 없음). stat 은 편집 미리보기 */
export function Tab({ keys, active, preview }: { keys: ServiceId[]; active: 'main' | ServiceId | null; preview?: boolean }) {
  const nav = useRef<HTMLElement>(null)
  const pill = useRef<HTMLSpanElement>(null)
  const idx = active === 'main' ? 0 : active ? keys.indexOf(active) + 1 || -1 : -1
  useSlidePill(nav, pill, preview ? -1 : idx, tabMemo, 'a', TAB_PILL)
  const cell = (key: string, on: boolean, to: string, icon: 'main' | ServiceId, label: string, main?: boolean) => {
    const cls = `t${on ? ' on' : ''}${main && on ? ' mn' : ''}`
    const inner = (
      <>
        <Icon name={icon === 'main' ? 'main' : SERVICES[icon].short} />
        <span>{label}</span>
      </>
    )
    // 미리보기는 그림일 뿐이라 누르지 않는다 (편집 초안을 두고 나가지 않게)
    return preview ? (
      <span key={key} className={cls}>
        {inner}
      </span>
    ) : (
      <Link key={key} to={to} className={cls} current={on}>
        {inner}
      </Link>
    )
  }
  return (
    <nav ref={nav} className={`tab${preview ? ' static' : ''}`} role={preview ? 'group' : undefined} aria-label={preview ? '아래 탭 미리보기' : '하단 탭'}>
      {!preview && idx >= 0 && <span ref={pill} className={`tab-pill${active === 'main' ? ' mn' : ''}`} aria-hidden="true" />}
      {cell('main', active === 'main', '/', 'main', '메인', true)}
      {keys.map((k) => cell(k, active === k, SERVICES[k].path, k, SERVICES[k].tab))}
    </nav>
  )
}

/** 봄 안 하위 탭(칩 줄). 고른 칩은 잉크 채움 */
export function Pills({ items, on, onPick }: { items: string[]; on: string; onPick?: (t: string) => void }) {
  return (
    <div className="chiprow">
      {items.map((t) => (
        <button key={t} type="button" className={`pill${t === on ? ' on' : ''}`} aria-pressed={t === on} onClick={() => onPick?.(t)}>
          {t}
        </button>
      ))}
    </div>
  )
}

export function Search({ placeholder, value, onChange }: { placeholder: string; value?: string; onChange?: (v: string) => void }) {
  return (
    <label className="search">
      <Icon name="search" />
      <input type="search" value={value} placeholder={placeholder} onChange={(e) => onChange?.(e.target.value)} />
    </label>
  )
}

/** 단추가 아닌 줄을 키보드로도 누르게: Enter(단추 역할이면 스페이스도). 안쪽 단추에서 올라온 키는 무시 */
export const pressKey = (run: () => void, space = false) => (e: KeyboardEvent) => {
  if (e.target !== e.currentTarget || !(e.key === 'Enter' || (space && e.key === ' '))) return
  e.preventDefault()
  run()
}

/** 목록 카드. art 는 그림 자리(점선) */
export function Card({ title, sub, art, to, onClick }: { title: ReactNode; sub?: ReactNode; art?: boolean; to?: string; onClick?: () => void }) {
  const inner = (
    <>
      {art && <div className="art" />}
      <div className="tx">
        <div className="t1">{title}</div>
        {sub && <div className="t2">{sub}</div>}
      </div>
      <span className="go">›</span>
    </>
  )
  return to ? (
    <Link to={to} className="card">
      {inner}
    </Link>
  ) : (
    <div className="card" onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onKeyDown={onClick && pressKey(onClick, true)}>
      {inner}
    </div>
  )
}

/** 큰 강조 카드: 그 봄 채움색, 안쪽 흰 알약 단추 */
export function Hero({ kicker, title, sub, action }: { kicker?: string; title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="hero">
      {kicker && <div className="k">{kicker}</div>}
      <div className="t">{title}</div>
      {sub && <div className="s">{sub}</div>}
      {action}
    </div>
  )
}

/** 오늘 줄 한 줄. late 면 남은 때를 굵게, done 이면 끝에 「했음」 */
export function TodayRow({ bom, title, when, late, onDone, to }: { bom: ServiceId; title: ReactNode; when: string; late?: boolean; onDone?: () => void; to?: string }) {
  return (
    <div className="tr" onClick={to ? () => navigate(to) : undefined} style={to ? { cursor: 'pointer' } : undefined}>
      <Dot bom={bom} />
      <div className="tx" role={to ? 'link' : undefined} tabIndex={to ? 0 : undefined} onKeyDown={to ? pressKey(() => navigate(to)) : undefined}>
        <div className="t1">{title}</div>
        <div className="t2">
          {SERVICES[bom].name} · {late ? <b>{when}</b> : when}
        </div>
      </div>
      {onDone ? (
        <button
          type="button"
          className="act"
          aria-label={typeof title === 'string' ? `${title} 했음` : undefined}
          onClick={(e) => {
            e.stopPropagation()
            onDone()
          }}
        >
          했음
        </button>
      ) : (
        <span className="go">›</span>
      )}
    </div>
  )
}

/** 카드 안 줄 묶음 (none 이면 한 줄 안내) */
export const TodayList = ({ children, none }: { children?: ReactNode; none?: string }) => (none ? <div className="tl none">{none}</div> : <div className="tl">{children}</div>)

/** 메인 블록 한 칸: 봄 점 · 이름 + 안쪽(값 한두 줄) + 「전체 보기 ›」. 누르면 그 봄 첫 칸 */
export function Block({ bom, children, onOpen }: { bom: ServiceId; children?: ReactNode; onOpen?: () => void }) {
  const open = onOpen ?? (() => navigate(SERVICES[bom].path))
  return (
    <div className="blk" role="link" tabIndex={0} onClick={open} onKeyDown={pressKey(open)}>
      <div>
        <div className="n">
          <Dot bom={bom} />
          {SERVICES[bom].name}
        </div>
        {children}
      </div>
      <div className="f">
        <span>전체 보기 </span>›
      </div>
    </div>
  )
}

export const Grid = ({ children, used }: { children: ReactNode; used?: boolean }) => <div className={`grid${used ? ' used' : ''}`}>{children}</div>

// 열린 시트 · 알림창 더미. Esc 와 Tab 가두기는 맨 위 것만 받는다
const layers: symbol[] = []

/** 떠 있는 판 공통: 열리면 초점을 안으로, Esc · 휴대폰 뒤로 가기로 닫기, Tab 은 판 안에서만, 뒤 화면 스크롤 잠금, 닫히면 초점을 연 자리로 */
function useLayer(onClose: () => void) {
  const box = useRef<HTMLElement>(null)
  const close = useRef(onClose)
  useEffect(() => void (close.current = onClose))
  useEffect(() => {
    const me = Symbol()
    const opener = document.activeElement as HTMLElement | null
    const root = document.documentElement
    layers.push(me)
    const free = catchBack(() => close.current())
    root.classList.add('locked')
    if (!box.current?.contains(opener)) box.current?.focus({ preventScroll: true })
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (layers.at(-1) !== me || e.isComposing) return
      if (e.key === 'Escape') return close.current()
      if (e.key !== 'Tab' || !box.current) return
      const all = [...box.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),select,textarea,[tabindex="0"]')].filter((x) => x.offsetParent)
      const now = document.activeElement
      const out = !box.current.contains(now) || now === box.current
      const edge = e.shiftKey ? all[0] : all.at(-1)
      if (!all.length || (!out && now !== edge) || (out && !e.shiftKey)) {
        if (!all.length) e.preventDefault()
        return
      }
      e.preventDefault()
      ;(e.shiftKey ? all.at(-1) : all[0])?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      layers.splice(layers.indexOf(me), 1)
      free()
      if (!layers.length) root.classList.remove('locked')
      if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true })
    }
  }, [])
  return box
}

/** 연 뒤 값이 바뀌었나. 시트의 dirty 에 넘긴다 */
export function useChanged(...values: unknown[]): boolean {
  const now = JSON.stringify(values)
  const [first] = useState(now)
  return now !== first
}

/** 쓴 내용이 있는데 닫으려 할 때 한 번 묻기 */
export const AskLeave = ({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) => (
  <Dialog title="저장하지 않고 닫기" text="쓴 내용이 사라짐" onClose={onStay}>
    <Btn onClick={onStay}>계속 쓰기</Btn>
    <Btn kind="ink" onClick={onLeave}>
      닫기
    </Btn>
  </Dialog>
)

/** 아래에서 올라오는 시트. 머리와 아래 단추는 고정, 가운데만 스크롤. 바깥을 누르면 닫힘. closeLabel 이 null 이면 머리 오른쪽 단추 없음. dirty 면 닫기 전에 한 번 묻는다 */
export function Sheet({ title, children, foot, closeLabel = '닫기', dirty, onClose }: { title: string; children?: ReactNode; foot?: ReactNode; closeLabel?: string | null; dirty?: boolean; onClose: () => void }) {
  const [ask, setAsk] = useState(false)
  const close = () => (dirty ? setAsk(true) : onClose())
  const box = useLayer(close)
  return (
    <>
      <div className="scrim" onClick={close} />
      <section ref={box} tabIndex={-1} className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="grab" />
        <div className="sheet-h">
          <h2>{title}</h2>
          {closeLabel && (
            <button type="button" className="btn sm" onClick={close}>
              {closeLabel}
            </button>
          )}
        </div>
        <div className="sheet-b">{children}</div>
        {foot && <div className="foot">{foot}</div>}
      </section>
      {ask && <AskLeave onStay={() => setAsk(false)} onLeave={onClose} />}
    </>
  )
}

/** 가운데 알림창 (확인 한 번) */
export function Dialog({ title, text, children, onClose }: { title: string; text: string; children: ReactNode; onClose: () => void }) {
  const box = useLayer(onClose)
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section ref={box} tabIndex={-1} className="dlg" role="alertdialog" aria-modal="true" aria-label={title}>
        <div className="t1">{title}</div>
        <p className="t2">{text}</p>
        <div className="foot">{children}</div>
      </section>
    </>
  )
}

/** 빈 상태. line 이면 점선 */
export function Empty({ title, sub, line, action }: { title: ReactNode; sub?: ReactNode; line?: boolean; action?: ReactNode }) {
  return (
    <div className={`empty${line ? ' line' : ''}`}>
      <div className="t1">{title}</div>
      {sub && <div className="t2">{sub}</div>}
      {action}
    </div>
  )
}

/** 출처 · 기준일 한 줄 */
export const Src = ({ children }: { children: ReactNode }) => <p className="src">{children}</p>

type BtnKind = 'pri' | 'ink' | 'line' | 'danger'
/** 단추. kind 없음 = 보조 흰 알약, pri = 그 봄 강조색, ink = 잉크 */
export function Btn({ kind, sm, block, dis, children, onClick, to, type = 'button' }: { kind?: BtnKind; sm?: boolean; block?: boolean; dis?: boolean; children: ReactNode; onClick?: () => void; to?: string; type?: 'button' | 'submit' }) {
  const cls = `btn${kind ? ' ' + kind : ''}${sm ? ' sm' : ''}${block ? ' block' : ''}${dis ? ' dis' : ''}`
  if (to && !dis)
    return (
      <Link to={to} className={cls}>
        {children}
      </Link>
    )
  return (
    <button type={type} className={cls} disabled={dis} onClick={onClick}>
      {children}
    </button>
  )
}

/** 작은 윤곽 알약(했음 · 숨기기 같은 줄 안 단추). q = 흐린 보조 */
export const Act = ({ children, onClick, q, fill }: { children: ReactNode; onClick?: () => void; q?: boolean; fill?: boolean }) => (
  <button type="button" className={`act${q ? ' q' : ''}${fill ? ' fill' : ''}`} onClick={onClick}>
    {children}
  </button>
)

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="field">
    <label>{label}</label>
    {children}
  </div>
)

/** 입력칸 (시안 .inp 모양). type 은 text · date · tel · number. max 는 날짜 · 숫자의 끝값, maxLength 는 글자 수 */
export function Input({ value, onChange, placeholder, type = 'text', label, max, maxLength }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string; label: string; max?: string | number; maxLength?: number }) {
  return <input className="inp val" aria-label={label} type={type} value={value} placeholder={placeholder} max={max} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} />
}

/** 고르기 칩 묶음 (계약 유형 같은). 다시 누르면 비움 */
export function Opts<T extends string>({ items, on, onPick }: { items: { id: T; label: string }[]; on: T | null; onPick: (id: T | null) => void }) {
  return (
    <div className="opts">
      {items.map((o) => (
        <button key={o.id} type="button" className={`pill${o.id === on ? ' on' : ''}`} aria-pressed={o.id === on} onClick={() => onPick(o.id === on ? null : o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Toggle({ on, lock, onChange, label }: { on: boolean; lock?: boolean; onChange?: (next: boolean) => void; label: string }) {
  return <button type="button" className={`tog${on ? ' on' : ''}${lock ? ' lock' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={() => !lock && onChange?.(!on)} />
}

/** 「✓ 했음」 옅은 면 */
export const Done = () => (
  <span className="done">
    <Icon name="check" />
    했음
  </span>
)

/** 안내 상자(흰 카드). soft 는 그 봄 옅은 면 */
export const Callout = ({ children, soft, style }: { children: ReactNode; soft?: boolean; style?: CSSProperties }) => (
  <div className={`callout${soft ? ' soft' : ''}`} style={style}>
    {children}
  </div>
)

/** 화면 한 장의 틀(폭 390). accent 가 있으면 body 에 data-service 를 달아 그 봄 강조색으로 바꾼다. 하단 탭이 없는 화면은 noTab */
export function Screen({ accent, noTab, children }: { accent?: ServiceId; noTab?: boolean; children: ReactNode }) {
  useLayoutEffect(() => {
    if (accent) document.body.dataset.service = accent
    else delete document.body.dataset.service
    return () => void delete document.body.dataset.service
  }, [accent])
  return <div className={`app${noTab ? ' no-tab' : ''}`}>{children}</div>
}
