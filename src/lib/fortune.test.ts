import { describe, expect, it } from 'vitest';
import { branchRelation, dailyFortune, tenGod } from './fortune';
import { computeSaju } from './saju';

describe('오늘의 운세', () => {
  it('십성', () => {
    expect(tenGod(0, 0)).toBe('bigyeon'); // 甲-甲
    expect(tenGod(0, 1)).toBe('geopjae'); // 甲-乙
    expect(tenGod(0, 2)).toBe('siksin'); // 甲-丙
    expect(tenGod(0, 3)).toBe('sanggwan'); // 甲-丁
    expect(tenGod(0, 4)).toBe('pyeonjae'); // 甲-戊
    expect(tenGod(0, 5)).toBe('jeongjae'); // 甲-己
    expect(tenGod(0, 6)).toBe('pyeongwan'); // 甲-庚
    expect(tenGod(0, 7)).toBe('jeonggwan'); // 甲-辛
    expect(tenGod(0, 8)).toBe('pyeonin'); // 甲-壬
    expect(tenGod(0, 9)).toBe('jeongin'); // 甲-癸
  });
  it('지지 관계', () => {
    expect(branchRelation(0, 1)).toBe('hap'); // 子丑
    expect(branchRelation(2, 11)).toBe('hap'); // 寅亥
    expect(branchRelation(0, 6)).toBe('chung'); // 子午
    expect(branchRelation(0, 4)).toBe('samhap'); // 子辰
    expect(branchRelation(8, 0)).toBe('samhap'); // 申子
    expect(branchRelation(3, 3)).toBe('same');
    expect(branchRelation(0, 2)).toBe('none');
  });
  it('같은 날 같은 결과, 점수 범위', () => {
    const saju = computeSaju({ calendar: 'solar', year: 1995, month: 3, day: 14, hour: 9, minute: 30, gender: 'f' });
    const seen = new Set<string>();
    for (let i = 0; i < 120; i++) {
      const d = new Date(Date.UTC(2026, 0, 1) + i * 86400e3);
      const f = dailyFortune(saju, d);
      expect(f).toEqual(dailyFortune(saju, d));
      expect(f.score).toBeGreaterThanOrEqual(30);
      expect(f.score).toBeLessThanOrEqual(98);
      seen.add(f.summary + f.love + f.work);
    }
    expect(seen.size).toBeGreaterThan(20);
  });
});
