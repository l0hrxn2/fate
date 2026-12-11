import { describe, expect, it } from 'vitest';
import { charmHeadline } from './friends';

describe('행운 부적 카드 제목', () => {
  it('두 명까지는 이름을 다 보여요', () => {
    expect(charmHeadline(['민지'])).toEqual({ shown: '민지님', rest: 0 });
    expect(charmHeadline(['민지', '도윤'])).toEqual({ shown: '민지님, 도윤님', rest: 0 });
  });
  it('셋부터는 외 N명', () => {
    expect(charmHeadline(['민지', '도윤', '서아', '하준'])).toEqual({ shown: '민지님, 도윤님', rest: 2 });
  });
});
