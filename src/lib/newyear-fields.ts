// 2027 신년운세: 분야별 운세 (연애·일·공부·재물·건강)
// 분야마다 그 분야에 관련된 기운으로 별점을 매기고, 질문 4~5개에 답해요.
import { josa } from './josa';
import { branchElement, stemElement, type Element } from './saju';
import { GROUP_OF, type Group } from './fortune-areas';
import { branchRel, type BranchRel, type MonthInfo, type YearAnalysis } from './newyear';
import { MONTH_SEASON } from './newyear-text';
import { luckyElement } from './newyear-overall';
import {
  COUPLE, COUPLE_PROMISE, EXAM, EXAM_GWIIN, EXAM_PASS, FIELD_TITLE, HABIT_AGE, HABIT_ELEMENT, HEADLINE,
  HEALTH_INTRO, HEALTH_Q, HEALTH_WHEN, HEALTH_WHEN_GOOD, INVEST, KEYWORDS, LOVE_CAUTION, LOVE_CHANCE,
  LOVE_HEAVY, LOVE_MATURE, LOVE_NEW, LOVE_Q, LOVE_WHEN, MEET_PLACE, MIND, MIND_ADD, MONEY_ADD,
  MONEY_CHANCE, MONEY_HABIT, MONEY_LEAK, MONEY_LEAK_FIRE, MONEY_Q, MONEY_WHEN, MONEY_WHEN_LOW, MOVE,
  ORGAN, ORGAN_KEYWORD, ORGAN_LEAD, PARTNER, PARTNER_LEAD, SPOUSE_ELEMENT, STUDY_ADD, STUDY_CAUTION,
  STUDY_CHANCE, STUDY_METHOD, STUDY_MOOD, STUDY_Q, STUDY_WHEN, STUDY_WHEN_LOW, WORK_CAUTION, WORK_CHANCE,
  WORK_GROUP, WORK_MONTH_BAD, WORK_MONTH_GOOD, WORK_Q, WORK_Q_TEEN, WORK_STYLE, WORK_TEEN, WORK_TIP,
  HEALTH_ONE, HEALTH_Q_ONE, HEALTH_SEASON, LOVE_Q_STYLE, LOVE_STRENGTH, LOVE_STYLE, LOVE_TWIST, MONEY_AGE,
  MONEY_Q_SOURCE, MONEY_SOURCE, MONEY_STYLE, ORGAN_SHORT, STUDY_AGE, STUDY_Q_SUBJECT, STUDY_SUBJECT,
  STUDY_SUBJECT_HWAGAE, WORK_AGE, WORK_TALENT,
  DAEUN_WORK, EXAM_GOAL, EXERCISE, FOOD, HELPER, HELPER_GWIIN, HELPER_TEEN, HEALTH_Q_STRESS, INVEST_AGE,
  LOVE_AGE, LOVE_AVOID, LOVE_CAUTION_MORE, MONEY_AVOID, MONEY_ROUTE, MONEY_ROUTE_HEAVY, MONEY_STRENGTH,
  PARTNER_TIP, SOURCE_USE, STRESS, STRESS_YEAR, STUDY_CAUTION_MORE, STUDY_PLACE, STUDY_SUBJECT_AGE,
  WORK_CAUTION_MORE, WORK_Q_HELPER, COUPLE_AGE, LOVE_CHARM, WORK_HARM, WORK_PLACE, STUDY_ROUTINE, STUDY_DAEUN,
  DAEUN_MONEY, MONEY_LUCKY, HEALTH_STRENGTH, MIND_STRENGTH, LOVE_MOOD, JOB_AGE, WORK_MOOD, EXAM_DAY, STUDY_REST,
  MONEY_WHEN_ACTION, MONEY_LEAK_AGE, HEALTH_WHEN_ORGAN, SLEEP, MONEY_MOOD, HEALTH_ONE_ADD, WORK_WHEN_ACTION,
  type FieldKey, type HealthReason, type LoveReason, type MoneyReason, type StudyReason,
} from './newyear-fields-text';

export type Stars = 1 | 2 | 3 | 4 | 5;
export interface FieldQA { q: string; a: string }
export interface FieldReading {
  key: FieldKey;
  title: string;
  stars: Stars;
  headline: string;
  keywords: string[];
  qa: FieldQA[];
}

const ORDER: Element[] = ['wood', 'fire', 'earth', 'metal', 'water'];
const OFFSET: Record<Group, number> = { bigeop: 0, siksang: 1, jaeseong: 2, gwanseong: 3, inseong: 4 };

/** 나에게 그 무리(재성·관성…)에 해당하는 오행 */
function groupElement(me: number, g: Group): Element {
  return ORDER[(ORDER.indexOf(stemElement(me)) + OFFSET[g]) % 5];
}

const REL_W: Record<BranchRel, number> = { hap: 1.5, samhap: 1, chung: -1.5, hyeong: -1, wonjin: -1, same: 0, none: 0 };

/** 계산에 자주 쓰는 것들 */
function ctx(a: YearAnalysis) {
  const me = a.saju.dayStem;
  const groups = new Set<Group>([GROUP_OF[a.stemGod], GROUP_OF[a.branchGod]]);
  const has = (g: Group) => groups.has(g);
  const gf = (g: Group) => a.favor[groupElement(me, g)];
  const relAt = (pos: 'day' | 'month') => a.branchRels.find((r) => r.pos === pos)?.rel ?? 'none';
  const love: Group = a.gender === 'm' ? 'jaeseong' : 'gwanseong';
  const monthGroups = (m: MonthInfo) => [GROUP_OF[m.stemGod], GROUP_OF[m.branchGod]];
  /** 그 달 글자 중 나에게 더 좋은(또는 나쁜) 쪽의 무리 */
  const monthGroup = (m: MonthInfo, wantGood: boolean) => {
    const sf = a.favor[stemElement(m.pillar.stem)];
    const bf = a.favor[branchElement(m.pillar.branch)];
    const useStem = wantGood ? sf >= bf : sf <= bf;
    return GROUP_OF[useStem ? m.stemGod : m.branchGod];
  };
  const monthFavor = (m: MonthInfo) => a.favor[stemElement(m.pillar.stem)] + a.favor[branchElement(m.pillar.branch)];
  return { me, has, gf, relAt, love, monthGroups, monthGroup, monthFavor, dayRel: relAt('day'), monthRel: relAt('month') };
}
type Ctx = ReturnType<typeof ctx>;

/** 달을 계절의 말로: 한여름, 늦가을… */
const season = (m: number) => MONTH_SEASON[m - 1];
const seasonIs = (m: number) => josa(season(m), '이', '가');

/** 점수가 가장 높은(낮은) 달 */
function pickMonth(a: YearAnalysis, score: (m: MonthInfo) => number, highest = true) {
  return [...a.months].sort((x, y) => (highest ? score(y) - score(x) : score(x) - score(y)) || x.month - y.month)[0];
}

/* ───────── 분야별 점수 (클수록 좋아요) ───────── */

export function fieldScores(a: YearAnalysis): Record<FieldKey, number> {
  const c = ctx(a);
  const weak = a.strength === 'weak';
  const strong = a.strength === 'strong';
  const loveIn = c.has(c.love);
  const both = GROUP_OF[a.stemGod] === c.love && GROUP_OF[a.branchGod] === c.love;

  const love =
    (loveIn ? 1.5 : 0) + (both ? 0.5 : 0) + 0.5 * c.gf(c.love) + REL_W[c.dayRel] +
    (weak && loveIn ? -0.5 : 0) + (a.daeunGod && GROUP_OF[a.daeunGod] === c.love ? 0.5 : 0) + 0.3 * a.flow;

  const monthStem = a.stemRels.find((r) => r.pos === 'month')?.rel;
  const work =
    0.4 * a.flow + { ...REL_W, chung: -0.8, hyeong: -1.5 }[c.monthRel] +
    (c.has('gwanseong') ? 0.8 * c.gf('gwanseong') : 0) + (c.has('siksang') ? 0.6 * c.gf('siksang') : 0) +
    (a.gwiin ? 1 : 0) + (monthStem === 'hap' ? 0.5 : monthStem === 'chung' ? -0.5 : 0);

  const study =
    0.3 * a.flow + (c.has('inseong') ? 1 + 0.6 * c.gf('inseong') : 0.4 * c.gf('inseong')) +
    (a.hwagae ? 1 : 0) + (c.has('jaeseong') ? -0.5 : 0) + (a.gwiin ? 0.7 : 0) + (weak ? 0.3 : 0);

  const money =
    0.4 * a.flow +
    (c.has('jaeseong') ? (weak ? -0.3 : 1.2) + 0.6 * c.gf('jaeseong') : 0.3 * c.gf('jaeseong')) +
    (c.has('bigeop') ? (strong ? -1.2 : 0.4) : 0) + (c.has('siksang') && !weak ? 0.8 : 0);

  const fireRisk = a.favor.fire < 0 ? (a.fireState === 'excess' ? 1.5 : 0.8) : 0;
  const earthRisk = a.favor.earth < 0 ? (a.earthState === 'excess' ? 1 : 0.6) : 0;
  const health =
    0.3 * a.flow - fireRisk - earthRisk +
    (a.birthSeason === 'summer' ? -1 : a.birthSeason === 'winter' ? 0.5 : 0) +
    (c.dayRel === 'chung' || c.dayRel === 'hyeong' ? -1 : c.dayRel === 'wonjin' ? -0.3 : 0) +
    (weak ? -0.5 : 0) + (a.ageGroup === '50s' ? -0.5 : 0);

  return { love, work, study, money, health };
}

/** 여러 사람을 계산해 별 1~5개가 대략 10% · 20% · 40% · 20% · 10%가 되도록 정한 경계 */
const STAR_CUTS: Record<FieldKey, [number, number, number, number]> = {
  love: [-2.0, -0.9, 0.8, 2.4],
  work: [-3.1, -1.4, 1.0, 2.7],
  study: [-0.7, 0.1, 1.7, 4.1],
  money: [-3.0, -1.6, 0.6, 2.8],
  health: [-4.3, -3.1, -0.8, 0.8],
};
function starsOf(key: FieldKey, score: number): Stars {
  const cuts = STAR_CUTS[key];
  return (1 + cuts.filter((c) => score >= c).length) as Stars;
}

function keywords(key: FieldKey, stars: Stars, extra: string | null) {
  const base = KEYWORDS[key][stars - 1];
  return extra && !base.includes(extra) ? [extra, base[0], base[1]] : [...base];
}

/** 다섯 무리 중 나에게 가장 좋은 쪽 (같으면 올해 들어오는 쪽) */
function bestGroup(a: YearAnalysis, c: Ctx): Group {
  const year = [GROUP_OF[a.stemGod], GROUP_OF[a.branchGod]];
  const all: Group[] = ['inseong', 'bigeop', 'siksang', 'jaeseong', 'gwanseong'];
  const w = (g: Group) => c.gf(g) + (year.includes(g) ? 0.5 : 0);
  return all.reduce((b, g) => (w(g) > w(b) ? g : b));
}

/** 조건에 맞는 문장 중 앞에서부터 n개 */
function firstOf(n: number, items: [boolean, string][]) {
  return items.filter(([ok]) => ok).slice(0, n).map(([, s]) => s);
}

/* ───────── 연애운 ───────── */

function love(a: YearAnalysis, c: Ctx, stars: Stars): FieldReading {
  const loveIn = c.has(c.love);
  const q1 = [LOVE_CHANCE[stars - 1]];
  if (loveIn && a.newGroups.includes(c.love)) q1.push(LOVE_NEW);
  else if (loveIn && stars <= 2) q1.push(LOVE_HEAVY);
  if (a.ageGroup === '40s' || a.ageGroup === '50s') q1.push(LOVE_MATURE);
  else q1.push(LOVE_AGE[a.ageGroup]!);

  // 언제: 도화 > 연인의 기운 > 짝 자리와 손잡는 달 > 기분 좋은 달
  const dayBranch = a.saju.day.branch;
  const lscore = (m: MonthInfo) =>
    (c.monthGroups(m).includes(c.love) ? 2 : 0) + (m.dohwa ? 2 : 0) + REL_W[branchRel(dayBranch, m.pillar.branch)] + 0.3 * m.flow;
  const ranked = [...a.months].sort((x, y) => lscore(y) - lscore(x) || x.month - y.month);
  const best = ranked[0];
  const reason: LoveReason = best.dohwa ? 'dohwa'
    : c.monthGroups(best).includes(c.love) ? 'loveGod'
    : branchRel(dayBranch, best.pillar.branch) === 'hap' ? 'hap' : 'flow';
  const next = ranked.find((m) => season(m.month) !== season(best.month) && Math.abs(m.month - best.month) > 1) ?? ranked[1];
  const avoid = ranked[11];
  const q2 = `${seasonIs(best.month)} 가장 유력해요. ${LOVE_WHEN[reason]} 그다음은 ${josa(season(next.month), '이에요', '예요')}. ${MEET_PLACE[GROUP_OF[a.stemGod]]} ${LOVE_AVOID(season(avoid.month))}`;

  // 어떤 사람: 올해 들어오는 연인의 기운, 없으면 기본(정재·정관)
  const god = [a.stemGod, a.branchGod].find((g) => GROUP_OF[g] === c.love) ?? (a.gender === 'm' ? 'jeongjae' : 'jeonggwan');
  const q3 = `${PARTNER_LEAD[loveIn ? 0 : 1]}${PARTNER[god]} ${SPOUSE_ELEMENT[branchElement(dayBranch)]} ${PARTNER_TIP[god]}`;

  const q4 = COUPLE[c.dayRel] + (loveIn && stars >= 4 ? ' ' + COUPLE_PROMISE : '') + ' ' + LOVE_STRENGTH[a.strength] + ' ' + COUPLE_AGE[a.ageGroup];
  const style = `${LOVE_STYLE[c.me]} ${LOVE_TWIST[GROUP_OF[a.stemGod]]} ${LOVE_MOOD[a.saju.mood]} ${LOVE_CHARM[luckyElement(a)]}`;

  const cautions = firstOf(3, [
    [a.gender === 'm' && c.has('bigeop'), LOVE_CAUTION.rival],
    [a.gender === 'f' && c.has('siksang'), LOVE_CAUTION.words],
    [c.dayRel === 'hyeong', LOVE_CAUTION_MORE.hyeong],
    [a.strength === 'weak' && loveIn, LOVE_CAUTION.weak],
    [c.has('inseong'), LOVE_CAUTION.think],
    [a.fireState === 'excess' || a.favor.fire < 0, LOVE_CAUTION_MORE.fire],
    [stars <= 3, LOVE_CAUTION.low],
    [stars >= 4, LOVE_CAUTION.high],
    [true, LOVE_CAUTION_MORE.money],
  ]);

  const extra = c.dayRel === 'hap' ? '결혼 이야기' : c.dayRel === 'chung' ? '관계의 변화' : loveIn && a.newGroups.includes(c.love) ? '첫 인연' : null;
  return {
    key: 'love', title: FIELD_TITLE.love, stars, headline: HEADLINE.love[stars - 1], keywords: keywords('love', stars, extra),
    qa: [
      { q: LOVE_Q[0], a: q1.join(' ') },
      { q: LOVE_Q_STYLE, a: style },
      ...[q2, q3, q4, cautions.join(' ')].map((ans, i) => ({ q: LOVE_Q[i + 1], a: ans })),
    ],
  };
}

/* ───────── 일·직장운 ───────── */

function work(a: YearAnalysis, c: Ctx, stars: Stars): FieldReading {
  const teen = a.ageGroup === 'teen';
  const sg = GROUP_OF[a.stemGod];
  const good = stars >= 3;
  const q1 = [WORK_CHANCE[stars - 1], teen ? WORK_TEEN[good ? 0 : 1] : WORK_GROUP[sg][c.gf(sg) > 0 ? 0 : 1], WORK_AGE[a.ageGroup]]
    .filter(Boolean).join(' ');

  const monthStem = a.stemRels.find((r) => r.pos === 'month')?.rel;
  const move = c.monthRel === 'chung' || monthStem === 'chung' || a.daeunChangeMonth !== null;
  let q2: string;
  if (teen) q2 = good ? MOVE.teenGood : MOVE.teenBad;
  else {
    q2 = move ? (good ? MOVE.moveGood : MOVE.moveBad) : good ? MOVE.stayGood : MOVE.stayBad;
    if (c.monthRel === 'hap' || monthStem === 'hap') q2 += ' ' + MOVE.offer;
    q2 += ' ' + JOB_AGE[a.ageGroup];
  }
  if (a.daeunGod) q2 += ' ' + DAEUN_WORK[GROUP_OF[a.daeunGod]][a.daeunFavor >= 0 ? 0 : 1];

  const workGroups: Group[] = ['gwanseong', 'siksang', 'jaeseong'];
  const wscore = (m: MonthInfo) =>
    c.monthGroups(m).filter((g) => workGroups.includes(g)).reduce((s, g) => s + 0.5 * c.gf(g), 0) +
    REL_W[branchRel(a.saju.month.branch, m.pillar.branch)] + 0.5 * m.flow + (m.gwiin ? 1 : 0);
  const best = pickMonth(a, wscore);
  const worst = pickMonth(a, wscore, false);
  const q3 = `${seasonIs(best.month)} 가장 힘이 실리는 때예요. ${WORK_MONTH_GOOD[c.monthGroup(best, true)]} ${WORK_WHEN_ACTION[stars <= 2 ? 0 : stars === 3 ? 1 : 2]} 반대로 ${season(worst.month)}에는 ${WORK_MONTH_BAD[c.monthGroup(worst, false)]}`;

  const q4 = `${WORK_TALENT[c.me]} ${WORK_MOOD[a.saju.mood]} ${WORK_STYLE[a.strength]} ${WORK_TIP[sg]} ${WORK_PLACE[luckyElement(a)]}`;

  // 도와줄 사람: 다섯 무리 중 나에게 가장 좋은 쪽 (같으면 올해 들어오는 쪽)
  const helper = bestGroup(a, c);
  const harm = (['inseong', 'bigeop', 'siksang', 'jaeseong', 'gwanseong'] as Group[]).reduce((b, g) => (c.gf(g) < c.gf(b) ? g : b));
  const help = `${(teen ? HELPER_TEEN : HELPER)[helper]}${a.gwiin ? ' ' + HELPER_GWIIN : ''}${teen ? '' : ' ' + WORK_HARM[harm]}`;

  const bad = (g: Group) => c.has(g) && c.gf(g) <= 0;
  const q5 = firstOf(3, [
    [c.monthRel === 'hyeong', WORK_CAUTION.hyeong],
    [c.monthRel === 'wonjin', WORK_CAUTION.wonjin],
    [c.monthRel === 'chung', WORK_CAUTION.chung],
    [bad('siksang'), WORK_CAUTION.siksang],
    [bad('gwanseong'), WORK_CAUTION.gwanseong],
    [bad('bigeop'), WORK_CAUTION.bigeop],
    [bad('jaeseong'), WORK_CAUTION.jaeseong],
    [bad('inseong'), WORK_CAUTION.inseong],
    [a.fireState === 'excess', WORK_CAUTION_MORE.fire],
    [a.strength === 'weak', WORK_CAUTION_MORE.weak],
    [stars <= 2, WORK_CAUTION.low],
    [stars >= 3, WORK_CAUTION.high],
    [true, WORK_CAUTION_MORE.base],
  ]).join(' ');

  const extra = teen ? null : c.monthRel === 'chung' ? '이동' : c.monthRel === 'hap' ? '좋은 제안' : c.monthRel === 'hyeong' ? '꼼꼼함' : null;
  const qs = teen ? WORK_Q_TEEN : WORK_Q;
  return {
    key: 'work', title: teen ? '학교·진로운' : FIELD_TITLE.work, stars, headline: HEADLINE.work[stars - 1],
    keywords: keywords('work', stars, extra),
    qa: [
      ...[q1, q2, q3].map((ans, i) => ({ q: qs[i], a: ans })),
      { q: WORK_Q_HELPER, a: help },
      ...[q4, q5].map((ans, i) => ({ q: qs[i + 3], a: ans })),
    ],
  };
}

/* ───────── 공부·시험운 ───────── */

function study(a: YearAnalysis, c: Ctx, stars: Stars): FieldReading {
  const q1 = [STUDY_CHANCE[stars - 1]];
  if (c.has('inseong')) q1.push(c.gf('inseong') > 0 ? STUDY_ADD.inseongGood : STUDY_ADD.inseongBad);
  else if (c.has('siksang')) q1.push(STUDY_ADD.siksang);
  if (a.hwagae) q1.push(STUDY_ADD.hwagae);
  q1.push(STUDY_AGE[a.ageGroup]);
  if (a.daeunGod) q1.push(STUDY_DAEUN[GROUP_OF[a.daeunGod]]);
  const subject = STUDY_SUBJECT[GROUP_OF[a.stemGod]] + (a.hwagae ? ' ' + STUDY_SUBJECT_HWAGAE : '') + ' ' + STUDY_SUBJECT_AGE[a.ageGroup];

  const q2 = `${STUDY_METHOD[stemElement(c.me)]} ${STUDY_MOOD[a.saju.mood]} ${STUDY_PLACE[luckyElement(a)]} ${STUDY_REST[a.saju.mood]}`;

  const sscore = (m: MonthInfo) =>
    c.monthGroups(m).filter((g) => g === 'inseong').length * (1 + 0.5 * c.gf('inseong')) + (m.gwiin ? 1 : 0) + 0.3 * m.flow;
  const best = pickMonth(a, sscore);
  const worst = pickMonth(a, sscore, false);
  const reason: StudyReason = c.monthGroups(best).includes('inseong') ? 'inseong'
    : best.gwiin ? 'gwiin' : c.monthGroups(best).includes('siksang') ? 'siksang' : 'flow';
  const q3 = `${seasonIs(best.month)} 공부에 가장 힘이 실리는 때예요. ${STUDY_WHEN[reason]} ${STUDY_WHEN_LOW(season(worst.month))} ${STUDY_ROUTINE[a.strength]}`;

  const band = stars <= 2 ? 0 : stars === 3 ? 1 : 2;
  const life = a.ageGroup === 'teen' ? 0 : a.ageGroup === '20s' ? 1 : 2;
  const q4 = [EXAM[band][life], EXAM_GOAL[band], EXAM_DAY[a.strength]];
  if (c.has('gwanseong') && c.has('inseong')) q4.push(EXAM_PASS);
  if (a.gwiin) q4.push(EXAM_GWIIN);

  const bad = (g: Group) => c.has(g) && c.gf(g) <= 0;
  const q5 = firstOf(3, [
    [c.has('jaeseong'), STUDY_CAUTION.jaeseong],
    [bad('siksang'), STUDY_CAUTION.siksang],
    [bad('inseong'), STUDY_CAUTION.inseong],
    [a.favor.fire < 0 || a.fireState === 'excess', STUDY_CAUTION.fire],
    [c.has('bigeop'), STUDY_CAUTION.bigeop],
    [true, STUDY_CAUTION.base],
    [true, STUDY_CAUTION_MORE.phone],
  ]).join(' ');

  const extra = a.hwagae ? '깊은 몰입' : a.gwiin ? '귀인' : null;
  return {
    key: 'study', title: FIELD_TITLE.study, stars, headline: HEADLINE.study[stars - 1], keywords: keywords('study', stars, extra),
    qa: [
      { q: STUDY_Q[0], a: q1.join(' ') },
      { q: STUDY_Q_SUBJECT, a: subject },
      ...[q2, q3, q4.join(' '), q5].map((ans, i) => ({ q: STUDY_Q[i + 1], a: ans })),
    ],
  };
}

/* ───────── 재물운 ───────── */

function money(a: YearAnalysis, c: Ctx, stars: Stars): FieldReading {
  const weak = a.strength === 'weak';
  const q1 = [MONEY_CHANCE[stars - 1]];
  if (c.has('jaeseong')) q1.push(weak ? MONEY_ADD.wealthHeavy : MONEY_ADD.wealth);
  if (c.has('siksang') && !weak) q1.push(MONEY_ADD.talent);
  // 들어오는 길: 올해 글자 중 나에게 더 좋은 쪽 (재능 이야기를 이미 했으면 다른 쪽)
  const yearGroups = [GROUP_OF[a.stemGod], GROUP_OF[a.branchGod]];
  const routes = [...yearGroups].sort((x, y) => c.gf(y) - c.gf(x));
  const route = q1.includes(MONEY_ADD.talent) && routes[0] === 'siksang' ? routes[1] : routes[0];
  q1.push(c.has('jaeseong') && weak ? MONEY_ROUTE_HEAVY : MONEY_ROUTE[route]);
  q1.push(MONEY_STYLE[c.me]);

  // 새는 곳: 올해 글자 중 나에게 가장 버거운 무리
  const leak = [...yearGroups].sort((x, y) => c.gf(x) - c.gf(y))[0];
  const avoid = firstOf(2, [
    [c.has('bigeop'), MONEY_AVOID.bigeop],
    [c.dayRel === 'chung', MONEY_AVOID.dayChung],
    [c.monthRel === 'chung', MONEY_AVOID.monthChung],
    [a.branchRels.some((r) => r.rel === 'hyeong'), MONEY_AVOID.hyeong],
    [true, MONEY_AVOID.base],
  ]);
  const q2 = [MONEY_LEAK[leak], MONEY_LEAK_AGE[a.ageGroup], a.favor.fire < 0 && a.fireState === 'excess' ? MONEY_LEAK_FIRE : '', ...avoid].filter(Boolean).join(' ');

  let q3 = c.has('bigeop') && a.strength === 'strong' ? INVEST.partner
    : weak || stars <= 2 ? INVEST.safe
    : c.gf('jaeseong') > 0 && stars >= 3 ? INVEST.good : INVEST.steady;
  if (a.daeunGod) q3 += ' ' + DAEUN_MONEY[GROUP_OF[a.daeunGod]][a.daeunFavor >= 0 ? 0 : 1];
  q3 += ' ' + INVEST_AGE[a.ageGroup];

  const mscore = (m: MonthInfo) =>
    c.monthGroups(m).filter((g) => g === 'jaeseong').length * (weak ? 0.5 : 1.5) +
    c.monthGroups(m).filter((g) => g === 'bigeop').length * (a.strength === 'strong' ? -1 : 0) + 0.5 * m.flow;
  const best = pickMonth(a, mscore);
  const worst = pickMonth(a, mscore, false);
  const reason: MoneyReason = c.monthGroups(best).includes('jaeseong') ? 'jaeseong'
    : c.monthGroups(best).includes('siksang') ? 'siksang' : 'flow';
  const q4 = `${seasonIs(best.month)} 돈의 흐름이 가장 좋은 때예요. ${MONEY_WHEN[reason]} ${MONEY_WHEN_ACTION[stars <= 2 ? 0 : stars === 3 ? 1 : 2]} ${MONEY_WHEN_LOW(season(worst.month))}`;

  const q5 = `${MONEY_HABIT[stemElement(c.me)]} ${MONEY_STRENGTH[a.strength]} ${MONEY_AGE[a.ageGroup]} ${MONEY_MOOD[a.saju.mood]} ${MONEY_LUCKY[luckyElement(a)]}`;
  // 뜻밖의 돈: 다섯 무리 중 나에게 가장 좋은 쪽 (같으면 올해 들어오는 쪽)
  const source = bestGroup(a, c);
  const sourceText = `${MONEY_SOURCE[source]} ${SOURCE_USE[stars <= 2 ? 0 : stars === 3 ? 1 : 2]}`;

  const extra = c.has('bigeop') && a.strength === 'strong' ? '돈거래 주의' : c.has('siksang') && !weak ? '부업' : null;
  return {
    key: 'money', title: FIELD_TITLE.money, stars, headline: HEADLINE.money[stars - 1], keywords: keywords('money', stars, extra),
    qa: [
      ...[q1.join(' '), q2].map((ans, i) => ({ q: MONEY_Q[i], a: ans })),
      { q: MONEY_Q_SOURCE, a: sourceText },
      ...[q3, q4, q5].map((ans, i) => ({ q: MONEY_Q[i + 2], a: ans })),
    ],
  };
}

/* ───────── 건강운 ───────── */

/** 올해 챙겨야 할 오행 두 가지 (먼저 챙길 것부터) */
function concern(a: YearAnalysis): [Element, Element] {
  const n = a.saju.elements;
  const score: Record<Element, number> = {
    fire: (a.favor.fire < 0 ? 1 : 0) + (a.fireState === 'excess' ? 1.5 : a.fireState === 'normal' ? 0.5 : 0),
    earth: (a.favor.earth < 0 ? 1 : 0) + (a.earthState === 'excess' ? 1.2 : 0.3),
    water: (n.water === 0 ? 1.5 : n.water <= 1 ? 0.8 : 0) + (a.favor.water > 0 ? 0.5 : 0),
    metal: (n.metal === 0 ? 1 : 0.3) + (a.favor.metal > 0 ? 0.3 : 0),
    wood: (n.wood === 0 ? 0.8 : 0) + (a.favor.wood > 0 ? 0.2 : 0),
  };
  const sorted = [...ORDER].sort((x, y) => score[y] - score[x]);
  return [sorted[0], sorted[1]];
}

function health(a: YearAnalysis, c: Ctx, stars: Stars): FieldReading {
  const [organ, organ2] = concern(a);
  const q1 = `${HEALTH_INTRO[stars - 1]} ${ORGAN_LEAD[stars <= 3 ? 0 : 1]}${ORGAN[organ]} ${ORGAN_SHORT[organ2]}도 함께 챙기면 좋아요. ${FOOD[organ]} ${HEALTH_STRENGTH[a.strength]} ${HEALTH_SEASON[a.birthSeason]}`;

  const dayBranch = a.saju.day.branch;
  const shock = (m: MonthInfo) => {
    const r = branchRel(dayBranch, m.pillar.branch);
    return r === 'chung' ? 1.5 : r === 'hyeong' ? 1 : 0;
  };
  const summer = (m: MonthInfo) => m.month >= 6 && m.month <= 8;
  const risk = (m: MonthInfo) => -c.monthFavor(m) + shock(m) + (summer(m) && a.favor.fire < 0 ? 1 : 0);
  const worst = pickMonth(a, risk);
  const best = pickMonth(a, risk, false);
  const reason: HealthReason = shock(worst) > 0 ? 'shock'
    : summer(worst) && a.favor.fire < 0 ? 'heat'
    : [11, 12, 1, 2].includes(worst.month) ? 'cold' : 'tired';
  const q2 = `${season(worst.month)}에 가장 조심하세요. ${HEALTH_WHEN[reason]} ${HEALTH_WHEN_ORGAN[organ]} ${HEALTH_WHEN_GOOD(season(best.month))}`;

  const heavy = (['gwanseong', 'inseong', 'siksang', 'bigeop', 'jaeseong'] as Group[]).find((g) => c.has(g) && c.gf(g) <= 0);
  const q3 = MIND[a.saju.mood] + (heavy ? ' ' + MIND_ADD[heavy] : stars >= 4 ? ' ' + MIND_ADD.good : '') + ' ' + MIND_STRENGTH[a.strength];

  const q4 = `${HABIT_ELEMENT[luckyElement(a)]} ${EXERCISE[a.strength]} ${SLEEP[a.saju.mood]} ${HABIT_AGE[a.ageGroup]}`;
  const stress = `${STRESS[c.me]} ${STRESS_YEAR[heavy ?? 'none']}`;

  return {
    key: 'health', title: FIELD_TITLE.health, stars, headline: HEADLINE.health[stars - 1],
    keywords: keywords('health', stars, ORGAN_KEYWORD[organ]),
    qa: [
      ...[q1, q2, q3].map((ans, i) => ({ q: HEALTH_Q[i], a: ans })),
      { q: HEALTH_Q_STRESS, a: stress },
      { q: HEALTH_Q[3], a: q4 },
      { q: HEALTH_Q_ONE, a: `${HEALTH_ONE[organ]} ${HEALTH_ONE_ADD[stars <= 2 ? 0 : stars === 3 ? 1 : 2]}` },
    ],
  };
}

export function fieldReadings(a: YearAnalysis): FieldReading[] {
  const c = ctx(a);
  const s = fieldScores(a);
  const st = (k: FieldKey) => starsOf(k, s[k]);
  return [love(a, c, st('love')), work(a, c, st('work')), study(a, c, st('study')), money(a, c, st('money')), health(a, c, st('health'))];
}

/** 분야 하나의 글자 수 (빈칸 포함) */
export const fieldLength = (f: FieldReading) =>
  f.headline.length + f.qa.reduce((s, x) => s + x.q.length + x.a.length, 0);
