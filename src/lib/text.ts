/** 글자 수 제한. 이모지 한가운데서 잘리면 남은 반쪽을 버린다 */
export const cut = (s: string, max: number): string => s.slice(0, max).replace(/[\uD800-\uDBFF]$/, '')

/** 주소에 넣을 글. 반쪽만 남은 이모지가 있으면 encodeURIComponent 가 오류를 내므로 먼저 걷는다 */
export const enc = (s: string): string => encodeURIComponent(s.replace(/\p{Surrogate}/gu, ''))
