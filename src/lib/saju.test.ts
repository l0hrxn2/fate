import { describe, expect, it } from 'vitest';
import { Solar } from 'lunar-javascript';
import { computeSaju, pillarName, type BirthInput } from './saju';

const base: BirthInput = { calendar: 'solar', year: 2000, month: 1, day: 1, hour: 12, minute: 0, gender: 'm' };
const at = (y: number, m: number, d: number, h: number | null, mi: number | null = 0, extra: Partial<BirthInput> = {}) =>
  computeSaju({ ...base, year: y, month: m, day: d, hour: h, minute: h === null ? null : mi, ...extra });

describe('computeSaju', () => {
  it('matches the reference calendar at noon on ordinary days', () => {
    let checked = 0;
    for (let y = 1940; y <= 2030; y += 3) {
      for (let m = 1; m <= 12; m++) {
        for (const d of [3, 10, 17, 24]) {
          const lunar = Solar.fromYmdHms(y, m, d, 12, 0, 0).getLunar();
          const table = lunar.getJieQiTable();
          const termToday = Object.values(table).some((s) => s.getYear() === y && s.getMonth() === m && s.getDay() === d);
          if (termToday) continue;
          if ((y === 1987 || y === 1988) && m >= 5 && m <= 10) continue; // 서머타임 구간은 따로 확인
          const ec = lunar.getEightChar();
          const r = at(y, m, d, 12);
          expect([pillarName(r.year), pillarName(r.month), pillarName(r.day), pillarName(r.hour!)]).toEqual([
            ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime(),
          ]);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  }, 10_000); // 날짜 1,000개 이상을 비교해서 5초 안팎이 걸려요. 이 테스트만 10초로 늘려요.

  it('2000-01-01 is a 戊午 day', () => {
    expect(pillarName(at(2000, 1, 1, 12).day)).toBe('戊午');
  });

  it('changes the year at the exact moment of 입춘 (2026-02-04 05:02 KST)', () => {
    expect(pillarName(at(2026, 2, 4, 5, 0).year)).toBe('乙巳');
    expect(pillarName(at(2026, 2, 4, 5, 10).year)).toBe('丙午');
    expect(pillarName(at(2026, 2, 4, 5, 10).month)).toBe('庚寅');
  });

  it('applies the 32-minute solar time correction to the hour', () => {
    // 01:10 KST → 00:38 진태양시 → 자시
    expect(at(2000, 6, 15, 1, 10).hour!.branch).toBe(0);
    // 01:40 KST → 01:08 → 축시
    expect(at(2000, 6, 15, 1, 40).hour!.branch).toBe(1);
  });

  it('moves the day pillar forward after 23:00 solar time', () => {
    const sameDayNoon = at(2000, 6, 15, 12);
    const late = at(2000, 6, 15, 23, 40); // 23:08 진태양시 → 다음 날 자시
    const nextNoon = at(2000, 6, 16, 12);
    expect(pillarName(late.day)).toBe(pillarName(nextNoon.day));
    expect(late.hour!.branch).toBe(0);
    // 00:20 KST → 전날 23:48 → 자시이고 일주는 그대로 그 날
    const early = at(2000, 6, 15, 0, 20);
    expect(pillarName(early.day)).toBe(pillarName(sameDayNoon.day));
    expect(early.hour!.branch).toBe(0);
  });

  it('subtracts an hour during Korean daylight saving time (1988)', () => {
    const r = at(1988, 7, 1, 13, 40); // 서머타임 13:40 → 표준 12:40 → 진태양시 12:08 → 오시
    expect(r.dstApplied).toBe(true);
    expect(r.hour!.branch).toBe(6);
  });

  it('counts only six characters when the hour is unknown', () => {
    const r = at(2000, 6, 15, null);
    expect(r.hour).toBeNull();
    expect(r.yangCount + r.yinCount).toBe(6);
    expect(r.mood).not.toBe('balanced');
  });

  it('yang count is always even for eight characters', () => {
    for (let d = 1; d <= 28; d++) {
      const r = at(1995, 3, d, 9, 30);
      expect(r.yangCount % 2).toBe(0);
      expect(Object.values(r.elements).reduce((a, b) => a + b, 0)).toBe(8);
    }
  });

  it('converts lunar dates including leap months', () => {
    const r = computeSaju({ ...base, calendar: 'lunar', year: 2023, month: 2, day: 5, leapMonth: true });
    expect(r.solarDate).toEqual({ year: 2023, month: 3, day: 26 });
  });
});
