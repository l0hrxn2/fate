// 대운: 10년마다 바뀌는 큰 흐름
//
// - 방향: 태어난 해의 천간이 양(甲丙戊庚壬)인 남자와 음(乙丁己辛癸)인 여자는 앞으로(순행),
//   나머지는 뒤로(역행) 흘러요.
// - 시작 나이: 태어난 순간부터 다음 절기(순행) 또는 지난 절기(역행)까지의 날 수를 3으로 나눠요.
//   (3일 = 1년)
// - 대운의 글자: 월주에서 한 칸씩 앞으로(순행) 또는 뒤로(역행) 가요.
// - 대운이 바뀌는 날짜를 실제로 계산해서, 그해 7월 1일에 흐르는 대운을 "그해의 대운"으로 봐요.
import { birthMoment, jieList, type BirthInput, type Pillar, type SajuResult } from './saju';

const mod = (n: number, m: number) => ((n % m) + m) % m;

const YEAR_MS = 365.2422 * 86400e3;

export interface DaeunStep {
  /** 대운수: 이 대운이 시작되는 대략의 나이(만 나이 기준) */
  age: number;
  /** 이 대운이 시작되는 순간(UTC 밀리초) */
  t: number;
  pillar: Pillar;
}

export interface Daeun {
  forward: boolean;
  /** 첫 대운의 대운수 */
  startAge: number;
  /** 첫 대운부터 차례로 (10개) */
  steps: DaeunStep[];
}

export function computeDaeun(input: BirthInput, saju: SajuResult): Daeun {
  const yangYear = saju.year.stem % 2 === 0;
  const forward = yangYear === (input.gender === 'm');
  const { utc } = birthMoment(input);
  const jies = jieList(saju.solarDate.year);
  let days: number;
  if (forward) {
    const next = jies.find((j) => j.t > utc)!;
    days = (next.t - utc) / 86400e3;
  } else {
    const prev = [...jies].reverse().find((j) => j.t <= utc)!;
    days = (utc - prev.t) / 86400e3;
  }
  // 3일 = 1년 → 하루 = 4개월
  const first = utc + (days / 3) * YEAR_MS;
  const startAge = Math.min(10, Math.max(1, Math.round(days / 3)));
  const step = forward ? 1 : -1;
  const steps = Array.from({ length: 10 }, (_, i) => ({
    age: startAge + i * 10,
    t: first + i * 10 * YEAR_MS,
    pillar: {
      stem: mod(saju.month.stem + step * (i + 1), 10),
      branch: mod(saju.month.branch + step * (i + 1), 12),
    },
  }));
  return { forward, startAge, steps };
}

/** 세는나이 */
export const koreanAge = (saju: SajuResult, year: number) => year - saju.solarDate.year + 1;

export interface DaeunInYear {
  /** 그해 한가운데(7월 1일)에 흐르는 대운. 첫 대운 전이면 null */
  current: DaeunStep | null;
  /** 몇 번째 대운인지(0부터, 첫 대운 전이면 -1) */
  index: number;
  /** 그해 안에 대운이 바뀌어요 */
  changesThisYear: boolean;
  /** 다음 해에 대운이 바뀌어요 */
  changesNextYear: boolean;
  next: DaeunStep | null;
}

const yearStart = (y: number) => Date.UTC(y, 0, 1) - 9 * 3600e3;

export function daeunInYear(d: Daeun, year: number): DaeunInYear {
  const mid = Date.UTC(year, 6, 1) - 9 * 3600e3;
  let index = -1;
  d.steps.forEach((s, i) => {
    if (s.t <= mid) index = i;
  });
  const within = (y: number) => d.steps.some((s) => s.t >= yearStart(y) && s.t < yearStart(y + 1));
  return {
    current: index >= 0 ? d.steps[index] : null,
    index,
    changesThisYear: within(year),
    changesNextYear: within(year + 1),
    next: d.steps[index + 1] ?? null,
  };
}
