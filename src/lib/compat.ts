// 연인 궁합: 계산과 글 조합
//
// 실제 사주 궁합에서 보는 것들을 따져요.
//   ① 서로의 일간이 상대 사주에서 어떤 십성인지 (남자는 재성, 여자는 관성이 연인 별)
//   ② 배우자 자리(일지)끼리의 관계: 육합·삼합·같은 글자·원진·형·충
//   ③ 일간(중심 기운)끼리의 관계: 천간 합, 서로 살려 줌(생), 누름(극)
//   ④ 상대 사주의 여덟 글자가 나에게 필요한 기운(용신)인지
//   ⑤ 띠(연지)끼리의 관계
//   ⑥ 음양의 조화
//   ⑦ 2027년 두 사람의 운 흐름
//   + 상대 사주에 나의 도화가 있는지
// 이 계산은 서버에서만 해요. 상대의 생년월일·태어난 시각은 화면으로 가지 않아요.
import { ELEMENTS, branchElement, computeSaju, stemElement, elementRelation, type BirthInput, type Element, type SajuResult } from './saju';
import { DOHWA, elementFavor, tenGod } from './fortune';
import { analyzeYear, branchRel, stemRel, type BranchRel } from './newyear';
import { josa } from './josa';
import * as X from './compat-text';
import type { Attract, AttractEnd, Band, Clash, Ctx, Factor, StemLink, Supply, YearBad } from './compat-text';

export const COMPAT_PRICE = 30;
export const compatKey = (friendId: string) => `compat.love.${friendId}`;

/* ───────── 분석 ───────── */

export interface CompatAnalysis {
  a: SajuResult;
  b: SajuResult;
  attractA: Attract;
  attractB: Attract;
  dohwa: boolean;
  life: BranchRel;
  link: StemLink;
  favA: Record<Element, number>;
  favB: Record<Element, number>;
  avgA: number;
  avgB: number;
  supply: Supply;
  tti: BranchRel;
  yearA: { score: number; flows: number[] };
  yearB: { score: number; flows: number[] };
  points: Record<'attract' | 'life' | 'stem' | 'supply' | 'tti' | 'yinyang' | 'year', number>;
  score: number;
  band: Band;
}

const MAX = { attract: 15, life: 20, stem: 20, supply: 25, tti: 10, yinyang: 5, year: 5 } as const;

function attractOf(myStem: number, theirStem: number, gender: 'm' | 'f'): Attract {
  switch (tenGod(myStem, theirStem)) {
    case 'bigyeon': case 'geopjae': return 'friend';
    case 'siksin': case 'sanggwan': return 'express';
    case 'jeongin': case 'pyeonin': return 'care';
    case 'jeongjae': return gender === 'm' ? 'jeong' : 'lead';
    case 'pyeonjae': return gender === 'm' ? 'pyeon' : 'lead';
    case 'jeonggwan': return gender === 'f' ? 'jeong' : 'guide';
    case 'pyeongwan': return gender === 'f' ? 'pyeon' : 'guide';
  }
}
const ATTRACT_PTS: Record<Attract, number> = { jeong: 7.5, pyeon: 6.5, care: 5, express: 5, guide: 4.5, lead: 4.5, friend: 4 };
const LIFE_PTS: Record<BranchRel, number> = { hap: 20, samhap: 17, same: 13, none: 12, wonjin: 7, hyeong: 6, chung: 4 };
const STEM_PTS: Record<StemLink, number> = { hap: 20, receives: 16, gives: 15, same: 13, controls: 9, controlled: 8 };
const TTI_PTS: Record<BranchRel, number> = { hap: 10, samhap: 9, same: 7, none: 7, wonjin: 4, hyeong: 3, chung: 2 };

const charsOf = (s: SajuResult): Element[] =>
  [s.year, s.month, s.day, s.hour].flatMap((p) => (p ? [stemElement(p.stem), branchElement(p.branch)] : []));
const pillarsOf = (s: SajuResult) => [s.year, s.month, s.day, s.hour].filter((p) => p !== null);

export function analyzeCompat(ia: BirthInput, ib: BirthInput): CompatAnalysis {
  const a = computeSaju(ia);
  const b = computeSaju(ib);
  const attractA = attractOf(a.dayStem, b.dayStem, ia.gender);
  const attractB = attractOf(b.dayStem, a.dayStem, ib.gender);
  const dohwa = pillarsOf(b).some((p) => p.branch === DOHWA[a.day.branch % 4]);
  const life = branchRel(a.day.branch, b.day.branch);
  const elA = stemElement(a.dayStem);
  const elB = stemElement(b.dayStem);
  const link: StemLink = stemRel(a.dayStem, b.dayStem) === 'hap' ? 'hap' : elementRelation(elA, elB);
  const favA = elementFavor(a);
  const favB = elementFavor(b);
  const avg = (fav: Record<Element, number>, chars: Element[]) => chars.reduce((s, e) => s + fav[e], 0) / chars.length;
  const avgA = avg(favA, charsOf(b)); // 상대가 나를 채우는 정도
  const avgB = avg(favB, charsOf(a)); // 내가 상대를 채우는 정도
  const goodA = avgA >= 0.5;
  const goodB = avgB >= 0.5;
  const supply: Supply = goodA && goodB ? 'both' : goodA ? 'me' : goodB ? 'them'
    : avgA <= 0.25 && avgB <= 0.25 && Math.min(avgA, avgB) <= -0.5 ? 'none' : 'mid';
  const tti = branchRel(a.year.branch, b.year.branch);
  const ya = analyzeYear(ia, a);
  const yb = analyzeYear(ib, b);
  const moods = [a.mood, b.mood].sort().join('+');
  const yinyang = moods === 'yang+yin' ? 5 : moods.includes('balanced') ? 4 : moods === 'yin+yin' ? 3 : 2.5;

  const points = {
    attract: ATTRACT_PTS[attractA] + ATTRACT_PTS[attractB],
    life: LIFE_PTS[life],
    stem: STEM_PTS[link],
    supply: ((avgA + 2) / 4) * 12.5 + ((avgB + 2) / 4) * 12.5,
    tti: TTI_PTS[tti],
    yinyang,
    year: ((ya.score + yb.score) / 200) * 5,
  };
  // 점수 합(대부분 50~75)을 보기 쉬운 점수로 펴요
  const raw = Object.values(points).reduce((s, n) => s + n, 0);
  const score = Math.max(35, Math.min(98, Math.round(72 + (raw - 62) * 1.3)));
  const band: Band = score >= 88 ? 'top' : score >= 76 ? 'good' : score >= 64 ? 'mid' : score >= 52 ? 'low' : 'hard';
  return {
    a, b, attractA, attractB, dohwa, life, link, favA, favB, avgA, avgB, supply, tti,
    yearA: { score: ya.score, flows: ya.months.map((m) => m.flow) },
    yearB: { score: yb.score, flows: yb.months.map((m) => m.flow) },
    points, score, band,
  };
}

/* ───────── 문장 고르기 ───────── */

export type Picks = Record<string, number>;

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * 같은 경우의 문장 버전 중 하나를 골라요.
 * 이미 고른 게 있으면 그대로 쓰고(같은 궁합은 늘 같은 글),
 * 없으면 내가 본 다른 궁합에서 덜 쓴 버전을 골라요(겹침 줄이기).
 */
export function makePicker(seed: string, saved: Picks | null, others: Picks[]) {
  const picks: Picks = {};
  const pick = (key: string, n: number) => {
    let i = saved?.[key];
    if (i === undefined || i < 0 || i >= n) {
      const start = hash(seed + '|' + key) % n;
      const count = Array.from({ length: n }, (_, k) => others.filter((o) => o[key] === k).length);
      const least = Math.min(...count);
      i = start;
      while (count[i] !== least) i = (i + 1) % n;
    }
    picks[key] = i;
    return i;
  };
  return { pick, picks };
}

/* ───────── 글 ───────── */

export interface CompatRow { label: string; stars: number; note: string }
export interface CompatSection { id: string; title: string; paras: string[] }
export interface CompatReading {
  score: number;
  band: Band;
  title: string;
  rows: CompatRow[];
  sections: CompatSection[];
}

export const SECTION_TITLES = [
  '한눈에 보는 두 사람',
  '서로에게 끌리는 별',
  '생활 궁합',
  '서로 채워 주는 점',
  '부딪히는 점과 푸는 법',
  '더 가까워지려면',
  '2027년 두 사람',
];

const LIFE_TAG: Record<BranchRel, string> = {
  hap: '짝을 이루는 육합', samhap: '한 무리인 삼합', same: '같은 글자', none: '무난한 사이',
  wonjin: '서운함이 쌓이는 원진', hyeong: '서로 다듬는 형', chung: '정반대인 충',
};
const LINK_TAG: Record<StemLink, string> = {
  hap: '하나로 묶이는 합', gives: '내가 힘을 실어 줌', receives: '상대가 힘을 실어 줌',
  same: '같은 기운', controls: '내 기운이 누르는 쪽', controlled: '상대 기운이 누르는 쪽',
};
const SUPPLY_TAG: Record<Supply, string> = {
  both: '서로 채워 줌', me: '상대가 나를 채워 줌', them: '내가 상대를 채워 줌', none: '각자 채워야 함', mid: '무난함',
};
const stars = (pts: number, max: number) => Math.max(1, Math.min(5, Math.round((pts / max) * 5)));

function needOf(fav: Record<Element, number>, s: SajuResult): { text: string; first: Element } {
  const best = ELEMENTS.filter((e) => fav[e] === 2).sort((x, y) => s.elements[x] - s.elements[y]);
  const names = best.map((e) => X.EL_NAME[e]);
  const text = names.length >= 2 ? `${josa(names[0], '과', '와')} ${names[1]}` : names[0];
  return { text, first: best[0] };
}

export function composeCompat(an: CompatAnalysis, friendName: string, pick: (key: string, n: number) => number): CompatReading {
  const elA = stemElement(an.a.dayStem);
  const elB = stemElement(an.b.dayStem);
  const needA = needOf(an.favA, an.a);
  const needB = needOf(an.favB, an.b);
  const c: Ctx = {
    N: friendName + '님', eA: X.EL_NAME[elA], eB: X.EL_NAME[elB], elA, elB,
    needA: needA.text, needB: needB.text, needAel: needA.first,
  };
  const two = <V>(key: string, arr: readonly V[]) => arr[pick(key, arr.length)];

  // 한눈에
  const ratio: Record<Factor, number> = {
    attract: an.points.attract / MAX.attract, life: an.points.life / MAX.life,
    stem: an.points.stem / MAX.stem, supply: an.points.supply / MAX.supply,
  };
  const factors = Object.keys(ratio) as Factor[];
  const top = factors.reduce((m, f) => (ratio[f] > ratio[m] ? f : m));
  const low = factors.reduce((m, f) => (ratio[f] < ratio[m] ? f : m));
  const title = `${two(`title.head.${top}`, X.TITLE_HEAD[top])} ${two(`title.tail.${an.band}`, X.TITLE_TAIL[an.band])}`;
  const summary = [
    two(`sum.top.${top}`, X.SUM_TOP[top]),
    low !== top && ratio[low] < 0.6 ? two(`sum.low.${low}`, X.SUM_LOW[low]) : two('sum.nolow', X.SUM_NO_LOW),
    two(`sum.end.${an.band}`, X.SUM_END[an.band]),
  ].join(' ');

  // 끌림
  const hotA = an.attractA === 'jeong' || an.attractA === 'pyeon';
  const hotB = an.attractB === 'jeong' || an.attractB === 'pyeon';
  const end: AttractEnd = hotA && hotB ? (an.attractA === 'pyeon' || an.attractB === 'pyeon' ? 'bothHot' : 'bothWarm')
    : hotA ? 'me' : hotB ? 'them' : 'none';
  const attract = [
    two(`attract.me.${an.attractA}`, X.ATTRACT_ME[an.attractA])(c) + ' ' + two(`attract.them.${an.attractB}`, X.ATTRACT_THEM[an.attractB])(c),
    two(`attract.end.${end}`, X.ATTRACT_END[end])(c) + (an.dohwa ? ' ' + two('attract.dohwa', X.DOHWA_LINE)(c) : ''),
  ];

  // 생활 궁합
  const role = elA === elB
    ? `두 사람 모두 ${josa(c.eA, '의', '의')} 기운이라, 함께 있으면 서로의 속도가 비슷해요.`
    : `${c.eA}인 나는 ${X.ROLE_A[elA]}, ${c.eB}인 ${c.N}은 ${X.ROLE_B[elB]}.`;
  const life = [two(`life.${an.life}`, X.LIFE[an.life]), `${role} ${X.STEM_LINE[an.link](c)}`];

  // 채워 주기
  const supply = [two(`supply.${an.supply}`, X.SUPPLY[an.supply])(c) + ' ' + X.SUPPLY_TAIL(c)];

  // 부딪히는 점: 센 것부터 두 개까지
  const clashes: Clash[] = [];
  if (an.life === 'chung' || an.life === 'hyeong' || an.life === 'wonjin') clashes.push(an.life);
  if (an.link === 'controls') clashes.push('iPress');
  if (an.link === 'controlled') clashes.push('theyPress');
  if (an.supply === 'none') clashes.push('needs');
  if (an.a.mood === 'yang' && an.b.mood === 'yang') clashes.push('bothYang');
  if (an.a.mood === 'yin' && an.b.mood === 'yin') clashes.push('bothYin');
  if (!clashes.length) clashes.push('calm');
  const clash = clashes.slice(0, 2).map((k) => two(`clash.${k}`, X.CLASH[k])(c));

  // 더 가까워지려면
  const near = [
    `${two(`near.${an.b.dayStem}`, X.NEAR_HEART[an.b.dayStem])(c)} ${X.NEAR_AVOID[an.b.dayStem](c)}`,
    X.NEAR_ME[elA](c),
  ];

  // 2027년
  const fa = an.yearA.flows;
  const fb = an.yearB.flows;
  const year = [X.YEAR_BOTH(X.YEAR_DESC(an.yearA.score), X.YEAR_DESC(an.yearB.score), c.N)];
  const good = fa.map((_, i) => i).filter((i) => fa[i] > -1 && fb[i] > -1)
    .sort((x, y) => fb[y] + fa[y] - (fb[x] + fa[x])).slice(0, 2).sort((x, y) => x - y);
  year.push(good.length
    ? two('year.good', X.YEAR_GOOD)(good.length === 2 ? `${josa(`${good[0] + 1}월`, '과', '와')} ${good[1] + 1}월` : `${good[0] + 1}월`)
    : two('year.nogood', X.YEAR_NO_GOOD));
  // 함께 가장 가라앉는 구간
  const sum = fa.map((v, i) => v + fb[i]);
  let bad: number[] = [];
  let run: number[] = [];
  const total = (r: number[]) => r.reduce((s, i) => s + sum[i], 0);
  for (let i = 0; i <= 12; i++) {
    if (i < 12 && sum[i] < -2) run.push(i);
    else {
      if (run.length && (!bad.length || total(run) < total(bad))) bad = run;
      run = [];
    }
  }
  if (bad.length) {
    const sa = bad.reduce((s, i) => s + fa[i], 0);
    const sb = bad.reduce((s, i) => s + fb[i], 0);
    const who: YearBad = sa < -1.5 * bad.length && sb < -1.5 * bad.length ? 'both' : sa < sb ? 'me' : 'them';
    const r = bad.length === 1 ? `${bad[0] + 1}월` : `${bad[0] + 1}~${bad[bad.length - 1] + 1}월`;
    year.push(two(`year.bad.${who}`, X.YEAR_BAD[who])(r, c.N));
  }

  const p = an.points;
  const rows: CompatRow[] = [
    { label: '서로에게 끌리는 별', stars: stars(p.attract, MAX.attract), note: { bothHot: '서로 연인 별', bothWarm: '서로 연인 별', me: '내 쪽 끌림이 커요', them: '상대 쪽 끌림이 커요', none: '천천히 자라는 끌림' }[end] },
    { label: '생활 궁합', stars: stars(p.life, MAX.life), note: LIFE_TAG[an.life] },
    { label: '중심 기운', stars: stars(p.stem, MAX.stem), note: LINK_TAG[an.link] },
    { label: '기운 채워 주기', stars: stars(p.supply, MAX.supply), note: SUPPLY_TAG[an.supply] },
    { label: '띠 궁합', stars: stars(p.tti, MAX.tti), note: LIFE_TAG[an.tti] },
    { label: '음양 · 올해 흐름', stars: stars(p.yinyang + p.year, MAX.yinyang + MAX.year), note: p.yinyang >= 4 ? '음양이 잘 어울려요' : '음양이 한쪽으로 쏠려요' },
  ];

  const bodies = [[summary], attract, life, supply, clash, near, year];
  return {
    score: an.score,
    band: an.band,
    title,
    rows,
    sections: SECTION_TITLES.map((t, i) => ({ id: `s${i}`, title: t, paras: bodies[i] })),
  };
}

/** 분석 + 글 + 고른 버전 */
export function compatReading(
  me: BirthInput, friend: BirthInput, friendName: string,
  seed: string, saved: Picks | null, others: Picks[],
) {
  const { pick, picks } = makePicker(seed, saved, others);
  const reading = composeCompat(analyzeCompat(me, friend), friendName, pick);
  return { reading, picks };
}

/** 글자 수 (공백 포함) */
export const readingLength = (r: CompatReading) =>
  r.title.length + r.sections.reduce((s, x) => s + x.paras.join(' ').length, 0);
