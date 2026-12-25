import { Btn, Empty, Screen, SubHeader } from '../ui'
import { APP_NAME } from '../lib/services'

export function NotFound() {
  return (
    <Screen noTab>
      <SubHeader title={APP_NAME} />
      <div className="body">
        <Empty line title="없는 화면" sub="주소가 바뀌었거나 잘못 적힌 링크" action={<Btn sm to="/">메인으로</Btn>} />
      </div>
    </Screen>
  )
}
