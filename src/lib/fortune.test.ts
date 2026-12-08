import { describe, expect, it } from 'vitest';
import { branchEvent, chartStrength, dailyFortune, elementFavor, tenGod, todaySinsal } from './fortune';
import { computeSaju } from './saju';

const base = { calendar: 'solar' as const, gender: 'f' as const };

describe('오늘의 운세', () => {
  it('십성', () => {
    const want = ['bigyeon', 'geopjae', 'siksin', 'sanggwan', 'pyeonjae', 'jeongjae', 'pyeongwan', 'jeonggwan', 'pyeonin', 'jeongin'];
    want.forEach((g, i) => expect(tenGod(0, i)).toBe(g)); // 甲 기준
  });

  it('지지 사건: 충·합·형·삼합', () => {
    expect(branchEvent(0, 6)).toBe('chung'); // 子午
    expect(branchEvent(0, 1)).toBe('hap'); // 子丑
    expect(branchEvent(2, 11)).toBe('hap'); // 寅亥
    expect(branchEvent(0, 3)).toBe('hyeong'); // 子卯
    expect(branchEvent(2, 5)).toBe('hyeong'); // 寅巳
    expect(branchEvent(4, 4)).toBe('hyeong'); // 辰辰 자형
    expect(branchEvent(0, 0)).toBe('none');
    expect(branchEvent(0, 4)).toBe('samhap'); // 子辰
    expect(branchEvent(0, 2)).toBe('none');
  });

  it('신강·신약과 좋은 오행', () => {
    // 2001-07-07 14:00: 辛巳년 乙未월 辛未일 乙未시 → 토(인성)가 많아 신강
    const s = computeSaju({ ...base, year: 2001, month: 7, day: 7, hour: 14, minute: 0 });
    expect(chartStrength(s).strong).toBe(true);
    const f = elementFavor(s);
    expect(f.water).toBeGreaterThan(0); // 식상
    expect(f.earth).toBeLessThan(0); // 인성
  });

  it('신살: 甲 일간은 丑·未일이 귀인', () => {
    const s = computeSaju({ ...base, year: 1995, month: 3, day: 14, hour: 9, minute: 30 });
    expect(s.dayStem).toBe(0);
    expect(todaySinsal(s, 1)).toBe('gwiin');
    expect(todaySinsal(s, 7)).toBe('gwiin');
  });

  it('같은 날 같은 결과, 60일 뒤 같은 일진이어도 달라질 수 있음', () => {
    const s = computeSaju({ ...base, year: 1995, month: 3, day: 14, hour: 9, minute: 30 });
    let differ = 0;
    for (let i = 0; i < 300; i++) {
      const d = new Date(Date.UTC(2026, 0, 1, 3) + i * 86400e3);
      const a = dailyFortune(s, d);
      expect(a).toEqual(dailyFortune(s, d));
      expect(a.score).toBeGreaterThanOrEqual(30);
      expect(a.score).toBeLessThanOrEqual(98);
      const b = dailyFortune(s, new Date(d.getTime() + 60 * 86400e3));
      expect(b.today).toEqual(a.today);
      if (b.summary + b.advice + b.score !== a.summary + a.advice + a.score) differ++;
    }
    expect(differ).toBeGreaterThan(100);
  });
});

describe('분야별 운세', () => {
  it('지지의 십성은 본기로 봐요', async () => {
    const { branchGod } = await import('./fortune-areas');
    expect(branchGod(0, 5)).toBe('siksin'); // 甲 기준 巳(본기 丙) → 식신
    expect(branchGod(0, 6)).toBe('sanggwan'); // 午(본기 丁) → 상관
    expect(branchGod(0, 0)).toBe('jeongin'); // 子(본기 癸) → 정인
    expect(branchGod(0, 11)).toBe('pyeonin'); // 亥(본기 壬) → 편인
  });

  it('연애는 성별에 따라 다른 기운을 보고, 별은 1~5개', async () => {
    const { areaReadings } = await import('./fortune-areas');
    const s = computeSaju({ ...base, year: 1995, month: 3, day: 14, hour: 9, minute: 30 });
    let differ = 0;
    for (let i = 0; i < 120; i++) {
      const d = new Date(Date.UTC(2026, 0, 1, 3) + i * 86400e3);
      const f = dailyFortune(s, d);
      const a = areaReadings(s, 'f', f, d);
      const b = areaReadings(s, 'm', f, d);
      expect(a.map((r) => r.key)).toEqual(['love', 'work', 'study', 'money']);
      for (const r of [...a, ...b]) {
        expect(r.stars).toBeGreaterThanOrEqual(1);
        expect(r.stars).toBeLessThanOrEqual(5);
        expect(r.situations).toHaveLength(r.key === 'study' ? 1 : 2);
      }
      if (a[0].stars !== b[0].stars) differ++;
      expect(a[1]).toEqual(b[1]); // 일은 성별과 상관없어요
    }
    expect(differ).toBeGreaterThan(10);
  });
});
