// 품목 타일 격자. 그림은 단독 앱(골라봄)의 품목 클레이 그림을 옮긴 것 (public/shop/art/<품목 id>.webp, 42장)
import { Icon } from '../../ui'
import { baseLabel, type Category } from './unitPrice'

export const Art = ({ id, size = 60, lazy }: { id: string; size?: number; lazy?: boolean }) => (
  <img className="pic" src={`/shop/art/${id}.webp`} alt="" width={size} height={size} loading={lazy ? 'lazy' : undefined} />
)

/** 세 칸 격자. low 는 넣은 상품의 최저 단가 글자, listed 는 내 목록에 담긴 품목 */
export function Tiles({ items, low, listed, onPick }: { items: Category[]; low: (c: Category) => string | null; listed: (c: Category) => boolean; onPick: (c: Category) => void }) {
  return (
    <div className="tiles">
      {items.map((c) => {
        const price = low(c)
        return (
          <button key={c.id} type="button" className="tile" onClick={() => onPick(c)}>
            <Art id={c.id} lazy />
            <span className="t1">{c.name}</span>
            <span className={`t2${price ? ' on' : ''}`}>
              {baseLabel(c)}
              {price && <b> {price}</b>}
            </span>
            {listed(c) && (
              <span className="in" role="img" aria-label="내 목록에 담김">
                <Icon name="check" />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
