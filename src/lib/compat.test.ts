import { describe, expect, it } from 'vitest';
import { analyzeCompat, compatReading, makePicker, readingLength, SECTION_TITLES } from './compat';
import type { BirthInput } from './saju';

const A: BirthInput = { calendar: 'solar', year: 1997, month: 12, day: 12, hour: 13, minute: 0, gender: 'm' };
const B: BirthInput = { calendar: 'solar', year: 1999, month: 5, day: 20, hour: 8, minute: 0, gender: 'f' };

describe('연인 궁합', () => {
  it('실제 궁합 요소를 따져요', () => {
    const an = analyzeCompat(A, B);
    // 戊 일간 남자에게 壬은 편재(연인 별), 壬 일간 여자에게 戊는 편관(연인 별)
    expect(an.attractA).toBe('pyeon');
    expect(an.attractB).toBe('pyeon');
    // 일지 子와 申은 삼합
    expect(an.life).toBe('samhap');
    // 흙이 물을 눌러요
    expect(an.link).toBe('controls');
    expect(an.score).toBeGreaterThanOrEqual(35);
    expect(an.score).toBeLessThanOrEqual(98);
  });

  it('일곱 단락, 1,000자 안팎이고 상대의 생년월일이나 사주 글자는 안 나와요', () => {
    const { reading } = compatReading(A, B, '지민', 'x', null, []);
    expect(reading.sections.map((s) => s.title)).toEqual(SECTION_TITLES);
    const len = readingLength(reading);
    expect(len).toBeGreaterThan(900);
    expect(len).toBeLessThan(1600);
    const all = JSON.stringify(reading);
    for (const bad of ['1999', '壬', '申', '甲辰', '5월 20일', 'undefined', 'NaN']) expect(all).not.toContain(bad);
  });

  it('같은 궁합은 늘 같은 글이에요', () => {
    const one = compatReading(A, B, '지민', 'v|f', null, []);
    const two = compatReading(A, B, '지민', 'v|f', one.picks, []);
    expect(two.reading).toEqual(one.reading);
  });

  it('다른 궁합에서 쓴 버전은 피해요', () => {
    const { pick } = makePicker('s', null, [{ k: 0 }, { k: 0 }]);
    expect(pick('k', 2)).toBe(1);
    const p2 = makePicker('s', { k: 0 }, [{ k: 0 }]);
    expect(p2.pick('k', 2)).toBe(0); // 이미 고른 건 그대로
  });

  it('시간을 모르는 사람도 계산돼요', () => {
    const { reading } = compatReading(A, { ...B, hour: null, minute: null }, '하윤', 'y', null, []);
    expect(reading.sections.every((s) => s.paras.every((p) => p.length > 10))).toBe(true);
  });
});
