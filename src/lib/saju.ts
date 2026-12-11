// 사주팔자 계산
//
// 기준
// - 입력 시각은 한국 시계 시각(KST)이에요. 1987~1988년 서머타임 기간이면 1시간을 빼요.
// - 년주·월주: 절기(입춘, 경칩 …)가 들어온 실제 순간과 태어난 순간을 비교해요.
// - 일주·시주: 진태양시(서울 경도 126.98° 기준, 표준시에서 32분을 뺀 시각)로 정해요.
// - 진태양시로 23시 이후면 자시이고, 일주도 다음 날로 넘어가요.
// - 음양은 천간·지지의 순서 기준이에요(甲丙戊庚壬, 子寅辰午申戌이 양).
import { Lunar, Solar } from 'lunar-javascript';

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
export const STEM_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
export const BRANCH_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];

export type Element = 'wood' | 'fire' | 'earth' | 'metal' | 'water';
export const ELEMENTS: Element[] = ['wood', 'fire', 'earth', 'metal', 'water'];
export const ELEMENT_KO: Record<Element, string> = {
  wood: '목',
  fire: '화',
  earth: '토',
  metal: '금',
  water: '수',
};

const STEM_ELEMENT: Element[] = ['wood', 'wood', 'fire', 'fire', 'earth', 'earth', 'metal', 'metal', 'water', 'water'];
const BRANCH_ELEMENT: Element[] = [
  'water', 'earth', 'wood', 'wood', 'earth', 'fire',
  'fire', 'earth', 'metal', 'metal', 'earth', 'water',
];

/** 서울 경도 보정: (135 - 126.98) × 4분 */
export const SOLAR_TIME_OFFSET_MIN = 32;

/** 월지를 정하는 12절(節)과 그 달의 지지 */
const JIE_BRANCH: Record<string, number> = {
  立春: 2, 惊蛰: 3, 清明: 4, 立夏: 5, 芒种: 6, 小暑: 7,
  立秋: 8, 白露: 9, 寒露: 10, 立冬: 11, 大雪: 0, 小寒: 1,
};
const JIE_PINYIN: Record<string, string> = {
  LI_CHUN: '立春', JING_ZHE: '惊蛰', DA_XUE: '大雪', XIAO_HAN: '小寒',
};

export interface BirthInput {
  calendar: 'solar' | 'lunar';
  year: number;
  month: number;
  day: number;
  /** 음력 윤달 여부 */
  leapMonth?: boolean;
  /** 모르면 null */
  hour: number | null;
  minute: number | null;
  gender: 'm' | 'f';
}

export interface Pillar {
  stem: number;
  branch: number;
}

export type YinYangMood = 'yang' | 'yin' | 'balanced';

export interface SajuResult {
  /** 실제로 계산에 쓴 양력 날짜 */
  solarDate: { year: number; month: number; day: number };
  year: Pillar;
  month: Pillar;
  day: Pillar;
  hour: Pillar | null;
  dayStem: number;
  yangCount: number;
  yinCount: number;
  mood: YinYangMood;
  elements: Record<Element, number>;
  /** 진태양시 보정 후 시각(시간을 알 때만) */
  solarTime: { hour: number; minute: number } | null;
  dstApplied: boolean;
}

/** 한국 서머타임(1987, 1988년) — 해당 기간이면 시계가 1시간 빨랐어요. */
function isKoreanDst(y: number, m: number, d: number, h: number): boolean {
  const periods: [number, number, number, number, number][] = [
    // year, start month, start day, end month, end day (02:00~03:00 전환)
    [1987, 5, 10, 10, 11],
    [1988, 5, 8, 10, 9],
  ];
  for (const [py, sm, sd, em, ed] of periods) {
    if (y !== py) continue;
    const t = m * 10000 + d * 100 + h;
    if (t >= sm * 10000 + sd * 100 + 2 && t < em * 10000 + ed * 100 + 3) return true;
  }
  return false;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** 베이징 시각(UTC+8)으로 표기된 Solar를 UTC 밀리초로 */
function beijingToUtc(s: { getYear(): number; getMonth(): number; getDay(): number; getHour(): number; getMinute(): number; getSecond(): number }) {
  return Date.UTC(s.getYear(), s.getMonth() - 1, s.getDay(), s.getHour() - 8, s.getMinute(), s.getSecond());
}

/** 앞뒤 해의 12절 시각 목록 (UTC 밀리초, 지지) */
export function jieList(year: number): { t: number; branch: number; lichun: boolean }[] {
  const out = new Map<number, { t: number; branch: number; lichun: boolean }>();
  for (const y of [year - 1, year, year + 1]) {
    const table = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();
    for (const key of Object.keys(table)) {
      const name = JIE_PINYIN[key] ?? key;
      if (!(name in JIE_BRANCH)) continue;
      const t = beijingToUtc(table[key]);
      out.set(t, { t, branch: JIE_BRANCH[name], lichun: name === '立春' });
    }
  }
  return [...out.values()].sort((a, b) => a.t - b.t);
}

export function toSolarDate(input: BirthInput) {
  if (input.calendar === 'solar') return { year: input.year, month: input.month, day: input.day };
  const lunar = Lunar.fromYmd(input.year, input.leapMonth ? -input.month : input.month, input.day);
  const s = lunar.getSolar();
  return { year: s.getYear(), month: s.getMonth(), day: s.getDay() };
}

/** 태어난 실제 순간(UTC 밀리초). 시간을 모르면 정오로 봐요. */
export function birthMoment(input: BirthInput) {
  const date = toSolarDate(input);
  const knownTime = input.hour !== null;
  const h = input.hour ?? 12;
  const mi = input.minute ?? 0;
  const dst = knownTime && isKoreanDst(date.year, date.month, date.day, h);
  return { utc: Date.UTC(date.year, date.month - 1, date.day, h - 9 - (dst ? 1 : 0), mi), dst };
}

export function computeSaju(input: BirthInput): SajuResult {
  const date = toSolarDate(input);
  const knownTime = input.hour !== null;
  const h = input.hour ?? 12;
  const mi = input.minute ?? 0;

  // 1) 태어난 실제 순간(UTC)
  const { utc, dst } = birthMoment(input);

  // 2) 년주·월주: 절기 순간 기준
  const jies = jieList(date.year);
  let current = jies[0];
  let lastLichun = jies.find((j) => j.lichun)!;
  for (const j of jies) {
    if (j.t <= utc) {
      current = j;
      if (j.lichun) lastLichun = j;
    }
  }
  const sajuYear = new Date(lastLichun.t + 9 * 3600e3).getUTCFullYear();
  const yearStem = mod(sajuYear - 4, 10);
  const yearBranch = mod(sajuYear - 4, 12);
  const monthBranch = current.branch;
  const monthOffset = mod(monthBranch - 2, 12); // 寅월 = 0
  const monthStem = mod(yearStem * 2 + 2 + monthOffset, 10);

  // 3) 진태양시: 서울 지방시 = UTC + 9시간 - 32분
  const local = new Date(utc + (9 * 60 - SOLAR_TIME_OFFSET_MIN) * 60e3);
  let dayDate = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
  const localHour = local.getUTCHours();
  const localMinute = local.getUTCMinutes();
  if (knownTime && localHour >= 23) dayDate = new Date(dayDate.getTime() + 86400e3);
  // 시간을 모르면 입력한 날짜 그대로 일주를 정해요.
  if (!knownTime) dayDate = new Date(Date.UTC(date.year, date.month - 1, date.day));

  const dayGanZhi = Solar.fromYmd(dayDate.getUTCFullYear(), dayDate.getUTCMonth() + 1, dayDate.getUTCDate())
    .getLunar()
    .getDayInGanZhi();
  const dayStem = STEMS.indexOf(dayGanZhi[0] as (typeof STEMS)[number]);
  const dayBranch = BRANCHES.indexOf(dayGanZhi[1] as (typeof BRANCHES)[number]);

  // 4) 시주
  let hour: Pillar | null = null;
  if (knownTime) {
    const hb = Math.floor(mod(localHour * 60 + localMinute + 60, 1440) / 120);
    hour = { stem: mod(dayStem * 2 + hb, 10), branch: hb };
  }

  const pillars: Pillar[] = [
    { stem: yearStem, branch: yearBranch },
    { stem: monthStem, branch: monthBranch },
    { stem: dayStem, branch: dayBranch },
    ...(hour ? [hour] : []),
  ];

  let yang = 0;
  const elements: Record<Element, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const p of pillars) {
    if (p.stem % 2 === 0) yang++;
    if (p.branch % 2 === 0) yang++;
    elements[STEM_ELEMENT[p.stem]]++;
    elements[BRANCH_ELEMENT[p.branch]]++;
  }
  const total = pillars.length * 2;
  const yin = total - yang;

  return {
    solarDate: date,
    year: pillars[0],
    month: pillars[1],
    day: pillars[2],
    hour,
    dayStem,
    yangCount: yang,
    yinCount: yin,
    mood: yang > yin ? 'yang' : yin > yang ? 'yin' : 'balanced',
    elements,
    solarTime: knownTime ? { hour: localHour, minute: localMinute } : null,
    dstApplied: dst,
  };
}

export const stemElement = (stem: number) => STEM_ELEMENT[stem];
export const branchElement = (branch: number) => BRANCH_ELEMENT[branch];
export const pillarName = (p: Pillar) => STEMS[p.stem] + BRANCHES[p.branch];
export const pillarKo = (p: Pillar) => STEM_KO[p.stem] + BRANCH_KO[p.branch];

/** 오늘(한국 날짜)의 일진 */
export function todayPillar(now = new Date()): Pillar {
  const k = new Date(now.getTime() + 9 * 3600e3);
  const gz = Solar.fromYmd(k.getUTCFullYear(), k.getUTCMonth() + 1, k.getUTCDate()).getLunar().getDayInGanZhi();
  return {
    stem: STEMS.indexOf(gz[0] as (typeof STEMS)[number]),
    branch: BRANCHES.indexOf(gz[1] as (typeof BRANCHES)[number]),
  };
}

/** 오행 관계: a가 b를 생하면 'gives', b가 a를 생하면 'receives', a가 b를 극하면 'controls', 반대면 'controlled', 같으면 'same' */
export function elementRelation(a: Element, b: Element) {
  const i = ELEMENTS.indexOf(a);
  const j = ELEMENTS.indexOf(b);
  if (i === j) return 'same' as const;
  if (mod(i + 1, 5) === j) return 'gives' as const;
  if (mod(j + 1, 5) === i) return 'receives' as const;
  if (mod(i + 2, 5) === j) return 'controls' as const;
  return 'controlled' as const;
}
