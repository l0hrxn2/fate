import { describe, expect, it } from 'vitest';
import { DEFAULT_DECOR, chargeHint, isCharged, lackingElement, sanitizeDecor } from './decor';
import { elementFavor } from './fortune';
import { ELEMENTS, computeSaju } from './saju';

describe('방 꾸미기', () => {
  it('부족한 기운은 도움이 되는 기운 중 가장 적은 것', () => {
    const saju = computeSaju({ year: 1990, month: 6, day: 21, hour: 12, minute: 0, gender: 'f', calendar: 'solar' });
    const el = lackingElement(saju);
    const favor = elementFavor(saju);
    expect(favor[el]).toBe(2);
    for (const e of ELEMENTS) if (favor[e] === 2) expect(saju.elements[el]).toBeLessThanOrEqual(saju.elements[e]);
  });

  it('깨진 저장값은 기본값으로', () => {
    expect(sanitizeDecor(null)).toEqual(DEFAULT_DECOR);
    expect(sanitizeDecor({ floor: 'tatami', wall: 'nope', sill: 'fishbowl', floorProp: null }))
      .toEqual({ ...DEFAULT_DECOR, floor: 'tatami', sill: 'fishbowl', floorProp: null });
  });

  it('부족한 기운 소품을 놓으면 충전 완료', () => {
    expect(isCharged(DEFAULT_DECOR, 'water')).toBe(false);
    expect(isCharged({ ...DEFAULT_DECOR, sill: 'fountain' }, 'water')).toBe(true);
    expect(isCharged({ ...DEFAULT_DECOR, floorProp: 'candle' }, 'fire')).toBe(true);
  });

  it('조사를 받침에 맞게 붙여요', () => {
    expect(chargeHint('water')).toBe('당신은 💧물 기운이 부족해요. 어항이나 분수로 기운을 충전해 보세요!');
    expect(chargeHint('fire')).toBe('당신은 🔥불 기운이 부족해요. 촛불이나 청사초롱으로 기운을 충전해 보세요!');
    expect(chargeHint('metal')).toBe('당신은 ⚔️쇠 기운이 부족해요. 종이나 엽전 더미로 기운을 충전해 보세요!');
  });
});

import { cleanName } from './profile';
describe('이름', () => {
  it('앞뒤 빈칸을 지우고 10자까지', () => {
    expect(cleanName('  해님  ')).toBe('해님');
    expect(cleanName('가나다라마바사아자차카')).toBe('가나다라마바사아자차');
    expect(cleanName('   ')).toBe('');
  });
});
