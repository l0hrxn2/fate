// 2027 신년운세: 계산
//
// 2027년은 정미년(丁未)이에요. 앞글자 정(丁)은 촛불 같은 불, 뒷글자 미(未)는 메마른 여름 흙이에요.
// 이 두 글자가 그 사람의 사주와 어떻게 만나는지를 아래 요소로 따져요.
//   ① 올해 글자의 십성(정丁·미未가 나에게 어떤 의미인지)
//   ② 신강·신약 (3단계)
//   ③ 불·흙이 나에게 좋은 기운인지 (용신·기신)
//   ④ 올해 글자와 내 사주 네 자리의 관계 (충·합·삼합·형·원진·같은 글자, 천간 합·충)
//   ⑤ 내 사주에 없거나 넘치는 오행
//   ⑥ 내 사주에 없던 십성을 올해 만나는지
//   ⑦ 지금 흐르는 대운
//   ⑧ 신살 (귀인·화개, 달마다 도화·역마·귀인)
//   ⑨ 나이대
//   ⑩ 태어난 계절 (뜨거운 해가 반가운지)
// 계산은 모두 기기에서 해요. 같은 사람은 늘 같은 결과가 나와요.
import {
  branchElement, computeSaju, stemElement,
  type BirthInput, type Element, type Pillar, type SajuResult,
} from './saju';
import { DOHWA, GWIIN, YEOKMA, chartStrength, elementFavor, tenGod, type Favor, type TenGod } from './fortune';
import { GROUP_OF, MAIN_STEM, branchGod, type Group } from './fortune-areas';
import { computeDaeun, daeunInYear, koreanAge, type DaeunInYear } from './daeun';

export const NEW_YEAR = 2027;
/** 丁未 */
export const NEW_YEAR_PILLAR: Pillar = { stem: 3, branch: 7 };

export type PillarPos = 'year' | 'month' | 'day' | 'hour';
export const POS_ORDER: PillarPos[] = ['day', 'month', 'year', 'hour'];

/* ───────── 글자 사이의 관계 ───────── */

export type BranchRel = 'chung' | 'hap' | 'hyeong' | 'samhap' | 'wonjin' | 'same' | 'none';
export const BRANCH_REL_ORDER: BranchRel[] = ['chung', 'hap', 'hyeong', 'samhap', 'wonjin', 'same'];

const SELF_PUNISH = new Set([4, 6, 9, 11]); // 辰午酉亥
const PUNISH_PAIRS = [[2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7], [0, 3]];
/** 원진: 子未 丑午 寅酉 卯申 辰亥 巳戌 */
const WONJIN_PAIRS = [[0, 7], [1, 6], [2, 9], [3, 8], [4, 11], [5, 10]];
const hasPair = (pairs: number[][], a: number, b: number) =>
  pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** 두 지지의 가장 센 관계 하나 */
export function branchRel(a: number, b: number): BranchRel {
  if (Math.abs(a - b) === 6) return 'chung';
  if ((a + b) % 12 === 1) return 'hap';
  if (a === b) return SELF_PUNISH.has(a) ? 'hyeong' : 'same';
  if (hasPair(PUNISH_PAIRS, a, b)) return 'hyeong';
  if (a % 4 === b % 4) return 'samhap';
  if (hasPair(WONJIN_PAIRS, a, b)) return 'wonjin';
  return 'none';
}

export type StemRel = 'hap' | 'chung' | 'none';
/** 천간 합(甲己 乙庚 丙辛 丁壬 戊癸)과 충(甲庚 乙辛 丙壬 丁癸) */
export function stemRel(a: number, b: number): StemRel {
  if (Math.abs(a - b) === 5) return 'hap';
  if (Math.abs(a - b) === 6 && Math.min(a, b) < 4) return 'chung';
  return 'none';
}

/** 관계가 운에 주는 무게 */
function relDelta(rel: BranchRel, pos: PillarPos): number {
  const near = pos === 'day' || pos === 'month';
  switch (rel) {
    case 'chung': return pos === 'day' ? -1.5 : near ? -1.2 : -0.8;
    case 'hyeong': return pos === 'day' ? -1 : -0.8;
    case 'wonjin': return -0.5;
    case 'hap': return near ? 1 : 0.7;
    case 'samhap': return 0.5;
    default: return 0;
  }
}

/* ───────── 분석 ───────── */

export type StrengthLevel = 'strong' | 'mid' | 'weak';
export type ElementState = 'missing' | 'normal' | 'excess';
export type AgeGroup = 'teen' | '20s' | '30s' | '40s' | '50s';
export type BirthSeason = 'spring' | 'summer' | 'autumn' | 'winter';

/** 태어난 달의 지지로 계절을 정해요. 인묘진 봄, 사오미 여름, 신유술 가을, 해자축 겨울 */
export function birthSeasonOf(monthBranch: number): BirthSeason {
  const order: BirthSeason[] = ['spring', 'summer', 'autumn', 'winter'];
  return order[Math.floor(((monthBranch + 10) % 12) / 3)];
}

export interface MonthInfo {
  /** 양력 달 1~12 */
  month: number;
  pillar: Pillar;
  stemGod: TenGod;
  branchGod: TenGod;
  /** 이 달 지지와 내 사주의 가장 센 관계 */
  rel: { rel: BranchRel; pos: PillarPos } | null;
  dohwa: boolean;
  yeokma: boolean;
  gwiin: boolean;
  flow: number;
}

export interface YearAnalysis {
  year: number;
  pillar: Pillar;
  saju: SajuResult;
  gender: 'm' | 'f';
  age: number;
  ageGroup: AgeGroup;
  birthSeason: BirthSeason;
  strength: StrengthLevel;
  ratio: number;
  favor: Record<Element, Favor>;
  stemGod: TenGod;
  branchGod: TenGod;
  /** 올해 지지(未)와 내 사주 자리들의 관계 (센 것부터) */
  branchRels: { rel: BranchRel; pos: PillarPos; branch: number }[];
  /** 해·묘가 모두 있어 해묘미 삼합이 완성돼요 */
  fullSamhap: boolean;
  /** 올해 천간(丁)과 내 사주 천간(일간 제외)의 합·충 */
  stemRels: { rel: Exclude<StemRel, 'none'>; pos: Exclude<PillarPos, 'day'> }[];
  fireState: ElementState;
  earthState: ElementState;
  /** 내 사주에 없던 십성 무리를 올해 만나요 */
  newGroups: Group[];
  daeun: DaeunInYear;
  /** 지금 대운 천간의 십성 */
  daeunGod: TenGod | null;
  /** 지금 대운의 천간·지지가 나에게 좋은 정도의 합 (−4 … +4) */
  daeunFavor: number;
  daeunRel: BranchRel;
  /** 대운이 바뀌는 달(그해 안에 바뀔 때) */
  daeunChangeMonth: number | null;
  gwiin: boolean;
  hwagae: boolean;
  months: MonthInfo[];
  flow: number;
  grade: 0 | 1 | 2 | 3 | 4;
  score: number;
}

const HWAGAE = [4, 1, 10, 7]; // 申子辰→辰, 巳酉丑→丑, 寅午戌→戌, 亥卯未→未

function pillarsOf(saju: SajuResult): [PillarPos, Pillar][] {
  const out: [PillarPos, Pillar][] = [['day', saju.day], ['month', saju.month], ['year', saju.year]];
  if (saju.hour) out.push(['hour', saju.hour]);
  return out;
}

function elementState(saju: SajuResult, e: Element): ElementState {
  const total = saju.hour ? 8 : 6;
  const n = saju.elements[e];
  if (n === 0) return 'missing';
  return n / total >= 0.375 ? 'excess' : 'normal';
}

function ageGroupOf(age: number): AgeGroup {
  if (age <= 19) return 'teen';
  if (age <= 29) return '20s';
  if (age <= 39) return '30s';
  if (age <= 49) return '40s';
  return '50s';
}

/** 한 지지와 내 사주의 가장 센 관계 */
function strongestRel(saju: SajuResult, branch: number) {
  for (const rel of BRANCH_REL_ORDER) {
    for (const [pos, p] of pillarsOf(saju)) if (branchRel(p.branch, branch) === rel) return { rel, pos };
  }
  return null;
}

/** 그해 양력 달마다 중순에 흐르는 월주 */
export function monthPillars(year: number): Pillar[] {
  return Array.from({ length: 12 }, (_, i) =>
    computeSaju({ calendar: 'solar', year, month: i + 1, day: 15, hour: 12, minute: 0, gender: 'f' }).month,
  );
}

export function analyzeYear(input: BirthInput, saju = computeSaju(input), year = NEW_YEAR): YearAnalysis {
  const ys = computeSaju({ calendar: 'solar', year, month: 7, day: 1, hour: 12, minute: 0, gender: 'f' }).year;
  const { ratio } = chartStrength(saju);
  const strength: StrengthLevel = ratio >= 0.6 ? 'strong' : ratio <= 0.4 ? 'weak' : 'mid';
  const favor = elementFavor(saju);
  const me = saju.dayStem;
  const stemEl = stemElement(ys.stem);
  const branchEl = branchElement(ys.branch);

  const branchRels = BRANCH_REL_ORDER.flatMap((rel) =>
    pillarsOf(saju)
      .filter(([, p]) => branchRel(p.branch, ys.branch) === rel)
      .map(([pos, p]) => ({ rel, pos, branch: p.branch })),
  );
  const branches = pillarsOf(saju).map(([, p]) => p.branch);
  // 해묘미처럼 올해 지지를 뺀 나머지 두 글자가 모두 있으면 삼합 완성
  const partners = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((b) => b !== ys.branch && b % 4 === ys.branch % 4);
  const fullSamhap = partners.every((b) => branches.includes(b));

  const stemRels: YearAnalysis['stemRels'] = [];
  for (const [pos, p] of pillarsOf(saju)) {
    if (pos === 'day') continue;
    const r = stemRel(p.stem, ys.stem);
    if (r !== 'none') stemRels.push({ rel: r, pos });
  }

  // 내 사주에 있는 십성 무리 (일간 자신은 빼요)
  const present = new Set<Group>();
  for (const [pos, p] of pillarsOf(saju)) {
    if (pos !== 'day') present.add(GROUP_OF[tenGod(me, p.stem)]);
    present.add(GROUP_OF[tenGod(me, MAIN_STEM[p.branch])]);
  }
  const stemGod = tenGod(me, ys.stem);
  const bGod = branchGod(me, ys.branch);
  const newGroups = [...new Set([GROUP_OF[stemGod], GROUP_OF[bGod]])].filter((g) => !present.has(g));

  // 대운
  const daeun = daeunInYear(computeDaeun(input, saju), year);
  const cur = daeun.current?.pillar ?? null;
  const daeunGod = cur ? tenGod(me, cur.stem) : null;
  const daeunFavor = cur ? favor[stemElement(cur.stem)] + favor[branchElement(cur.branch)] : 0;
  const daeunRel = cur ? branchRel(cur.branch, ys.branch) : 'none';
  let daeunChangeMonth: number | null = null;
  if (daeun.changesThisYear) {
    const t = [daeun.current, daeun.next].find((s) => s && new Date(s.t + 9 * 3600e3).getUTCFullYear() === year);
    if (t) daeunChangeMonth = new Date(t.t + 9 * 3600e3).getUTCMonth() + 1;
  }

  // 신살
  const gwiin = GWIIN[me].includes(ys.branch);
  const hwagae = HWAGAE[saju.day.branch % 4] === ys.branch || HWAGAE[saju.year.branch % 4] === ys.branch;

  // 달마다
  const months: MonthInfo[] = monthPillars(year).map((p, i) => {
    const rel = strongestRel(saju, p.branch);
    const g = GWIIN[me].includes(p.branch);
    const flow =
      favor[stemElement(p.stem)] + favor[branchElement(p.branch)] +
      (rel ? 0.6 * relDelta(rel.rel, rel.pos) : 0) + (g ? 0.5 : 0);
    return {
      month: i + 1,
      pillar: p,
      stemGod: tenGod(me, p.stem),
      branchGod: branchGod(me, p.branch),
      rel,
      dohwa: DOHWA[saju.day.branch % 4] === p.branch,
      yeokma: YEOKMA[saju.day.branch % 4] === p.branch,
      gwiin: g,
      flow,
    };
  });

  // 한 해의 흐름
  const relSum = Math.max(-2, Math.min(2, branchRels.reduce((s, r) => s + relDelta(r.rel, r.pos), 0)));
  const stemSum = stemRels.reduce((s, r) => s + (r.rel === 'hap' ? 0.5 : -0.5), 0);
  // 뜨겁고 메마른 해라 겨울에 태어난 사람에게는 반갑고, 여름에 태어난 사람에게는 버거워요.
  const birthSeason = birthSeasonOf(saju.month.branch);
  const season = birthSeason === 'winter' ? 1 : birthSeason === 'summer' ? -1 : 0;
  const flow =
    0.8 * (favor[stemEl] + favor[branchEl]) + relSum + stemSum + (gwiin ? 1 : 0) + 0.3 * daeunFavor + season;
  // 등급 나눔: 여러 사람을 계산해 보고 대략 15% · 30% · 25% · 20% · 10%가 되도록 정했어요.
  const grade = flow >= 3.2 ? 0 : flow >= -0.2 ? 1 : flow >= -2.3 ? 2 : flow >= -4.2 ? 3 : 4;
  const score = Math.max(40, Math.min(96, Math.round(70 + flow * 4)));

  const age = koreanAge(saju, year);
  return {
    year, pillar: ys, saju, gender: input.gender, age, ageGroup: ageGroupOf(age), birthSeason,
    strength, ratio, favor, stemGod, branchGod: bGod,
    branchRels, fullSamhap, stemRels,
    fireState: elementState(saju, 'fire'), earthState: elementState(saju, 'earth'),
    newGroups, daeun, daeunGod, daeunFavor, daeunRel, daeunChangeMonth,
    gwiin, hwagae, months, flow, grade, score,
  };
}
