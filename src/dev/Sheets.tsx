// 개발 서버 전용: 우리 집 묻기 시트(SH-HOME)를 봄 화면 위에 띄워 본다. /dev/sheets?state=sh-home | sh-home-setup
import { useState } from 'react'
import { Empty, Screen, SubHeader, Tab } from '../ui'
import { HomeSheet } from '../screens/HomeForm'

export default function Sheets() {
  const state = new URLSearchParams(window.location.search).get('state') ?? 'sh-home'
  const [open, setOpen] = useState(true)
  return (
    <Screen accent="care">
      <SubHeader title="관리" icon="care" />
      <div className="body">
        <Empty title="우리 집 넣으면 만기 일정이 생김" action={<span className="btn pri sm" style={{ marginTop: 14 }}>우리 집 넣기</span>} />
      </div>
      <Tab keys={['care', 'discard', 'fix', 'save']} active="care" />
      {open && <HomeSheet fields={state === 'sh-home-setup' ? 'dwelling' : 'lease'} onClose={() => setOpen(false)} />}
    </Screen>
  )
}
