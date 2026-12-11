// 2027 신년운세: 올해 전체 흐름 (8단락, 약 3,000자)
import { josa } from './josa';
import { BRANCHES, BRANCH_KO, branchElement, pillarKo, pillarName, stemElement, type Element } from './saju';
import { GROUP_OF, branchGod, type Group } from './fortune-areas';
import { tenGod, type TenGod } from './fortune';
import { type MonthInfo, type YearAnalysis } from './newyear';
import {
  ACTION, BEFORE_DAEUN, CHARACTER_LINE, DAEUN_CHANGE_NEXT, DAEUN_CHANGE_THIS, DAEUN_GROUP, DAEUN_REL,
  DAEUN_SYNERGY, DOHWA_MONTH, EARTH_STATE, FIRE_STATE, FIRST_HALF, FULL_SAMHAP, GWIIN_MONTH, GWIIN_YEAR,
  DAEUN_HALF_THEME, HWAGAE_YEAR, INTRO, LUCKY_ELEMENT, SEASON_BAD, SEASON_GOOD, SEASON_MONTHS, type Season, MOOD_TEXT, STRENGTH_CLOSING, MONTH_BAD, MONTH_GOOD, NEW_GROUP, NEW_GROUP_LOVE, NO_YEAR_SINSAL, POS_MEANING,
  POS_NAME, QUIET_YEAR, REL_DESC, REL_MONTH_TIP, REL_TEXT, SECOND_HALF, STEM_REL_TEXT, STRENGTH_TEXT,
  WOOD_TAIL, YEOKMA_MONTH,
} from './newyear-text';

export interface Section {
  title: string;
  body: string[];
}

export interface OverallFlow {
  sections: Section[];
  characterLine: string;
}

/** 1월, 7월 → "1월과 7월" / 세 개 이상 → "1월, 7월, 11월" */
export function monthList(ms: number[]) {
  const s = ms.map((m) => `${m}월`);
  if (s.length <= 1) return s.join('');
  if (s.length === 2) return `${josa(s[0], '과', '와')} ${s[1]}`;
  return s.join(', ');
}

/** 축(丑)이, 오(午)가 */
function branchWithJosa(b: number) {
  const ko = BRANCH_KO[b];
  const particle = josa(ko, '이', '가').slice(ko.length);
  return `${ko}(${BRANCHES[b]})${particle}`;
}

const good = (n: number) => n > 0;

function section1(a: YearAnalysis): Section {
  const me = a.saju.dayStem;
  return { title: '올해의 큰 그림', body: [INTRO[me], STRENGTH_TEXT[me][a.strength], MOOD_TEXT[a.saju.mood]] };
}

function section2(a: YearAnalysis): Section {
  const me = a.saju.dayStem;
  const body = [
    FIRST_HALF[me][good(a.favor[stemElement(a.pillar.stem)]) ? 0 : 1],
    SECOND_HALF[me][good(a.favor[branchElement(a.pillar.branch)]) ? 0 : 1],
  ];
  for (const r of a.stemRels) body.push(STEM_REL_TEXT[r.rel][r.pos]);
  return { title: '상반기와 하반기', body };
}

function section3(a: YearAnalysis): Section {
  const shown = a.branchRels.filter((r) => r.rel !== 'none').slice(0, 2);
  if (shown.length === 0) return { title: '내 사주와 올해의 만남', body: [QUIET_YEAR] };
  const body = shown.map((r, i) => {
    if (r.rel === 'none') return '';
    const months = a.months
      .filter((m) => m.pillar.branch === r.branch || m.pillar.branch === a.pillar.branch)
      .map((m) => m.month);
    const parts = [
      `${i === 0 ? '' : '또 '}당신의 ${POS_NAME[r.pos]}에는 ${branchWithJosa(r.branch)} 있어요. 올해의 미(未)는 이 글자와 ${REL_DESC[r.rel](BRANCH_KO[r.branch])}.`,
      POS_MEANING[r.pos],
      REL_TEXT[r.rel][r.pos],
    ];
    if (r.rel === 'samhap') parts.push(WOOD_TAIL[good(a.favor.wood) ? 0 : 1]);
    if (months.length) parts.push(`이 흐름은 특히 ${monthList(months)}에 강하게 느껴질 수 있어요. ${REL_MONTH_TIP[r.rel]}`);
    return parts.join(' ');
  });
  if (a.fullSamhap) body.push(FULL_SAMHAP);
  return { title: '올해 흔들리는 자리', body };
}

/** 나에게 가장 좋은 오행. 같은 점수면 올해 들어오지 않는 기운(불·흙이 아닌 것)을 먼저 골라요. */
export function luckyElement(a: YearAnalysis): Element {
  const order: Element[] = ['water', 'metal', 'wood', 'fire', 'earth'];
  return order.reduce((best, e) => (a.favor[e] > a.favor[best] ? e : best), order[0]);
}

function section4(a: YearAnalysis): Section {
  const body = [
    FIRE_STATE[a.fireState][good(a.favor.fire) ? 0 : 1] + ' ' + EARTH_STATE[a.earthState][good(a.favor.earth) ? 0 : 1],
  ];
  const loveGroup: Group = a.gender === 'm' ? 'jaeseong' : 'gwanseong';
  for (const g of a.newGroups) body.push(NEW_GROUP[g] + (g === loveGroup ? ' ' + NEW_GROUP_LOVE : ''));
  body.push(LUCKY_ELEMENT[luckyElement(a)]);
  return { title: '채워지는 기운, 넘치는 기운', body };
}

function section5(a: YearAnalysis): Section {
  const d = a.daeun;
  if (!d.current || !a.daeunGod) return { title: '10년 흐름 속의 올해', body: [BEFORE_DAEUN] };
  const startYear = new Date(d.current.t + 9 * 3600e3).getUTCFullYear();
  const name = `${pillarKo(d.current.pillar)}(${pillarName(d.current.pillar)})`;
  const dGood = a.daeunFavor >= 0;
  const yGood = a.grade <= 2;
  const firstHalf = a.year - startYear < 5;
  const halfGod = firstHalf ? tenGod(a.saju.dayStem, d.current.pillar.stem) : branchGod(a.saju.dayStem, d.current.pillar.branch);
  const body = [
    `지금 당신은 ${name} 대운 속에 있어요. ${startYear}년 무렵 시작해 ${startYear + 10}년 무렵까지 이어지는 10년의 흐름이에요. ` +
      DAEUN_GROUP[GROUP_OF[a.daeunGod]][dGood ? 0 : 1] +
      ` 지금은 이 대운의 ${firstHalf ? '앞' : '뒤'} 5년이라, 그중에서도 '${DAEUN_HALF_THEME[GROUP_OF[halfGod]]}'의 기운이 더 크게 느껴지는 때예요.`,
    DAEUN_SYNERGY[yGood ? 0 : 1][dGood ? 0 : 1],
  ];
  const rel = DAEUN_REL[a.daeunRel];
  if (rel) body.push(rel);
  if (a.daeunChangeMonth) {
    const after = a.daeunChangeMonth >= 7 && d.next ? d.next : d.current;
    body.push(DAEUN_CHANGE_THIS(a.daeunChangeMonth, `${pillarKo(after.pillar)}(${pillarName(after.pillar)})`));
  } else if (d.changesNextYear) {
    body.push(DAEUN_CHANGE_NEXT);
  }
  return { title: '10년 흐름 속의 올해', body };
}

function section6(a: YearAnalysis): Section {
  const body: string[] = [];
  if (a.gwiin) body.push(GWIIN_YEAR);
  if (a.hwagae) body.push(HWAGAE_YEAR);
  if (!body.length) body.push(NO_YEAR_SINSAL);
  const monthly: string[] = [];
  const dohwa = a.months.find((m) => m.dohwa);
  const yeokma = a.months.find((m) => m.yeokma);
  if (dohwa) monthly.push(DOHWA_MONTH(dohwa.month));
  if (yeokma) monthly.push(YEOKMA_MONTH(yeokma.month));
  const gwiinMonths = a.months.filter((m) => m.gwiin).map((m) => m.month);
  if (gwiinMonths.length) monthly.push(GWIIN_MONTH(monthList(gwiinMonths)));
  if (monthly.length) body.push(monthly.join(' '));
  return { title: '올해 붙는 특별한 기운', body };
}

/** 좋은 달은 더 좋은 쪽, 조심할 달은 더 나쁜 쪽 글자의 십성으로 이유를 붙여요. */
function monthReason(a: YearAnalysis, m: MonthInfo, wantGood: boolean) {
  const sf = a.favor[stemElement(m.pillar.stem)];
  const bf = a.favor[branchElement(m.pillar.branch)];
  const god: TenGod = wantGood ? (sf >= bf ? m.stemGod : m.branchGod) : (sf <= bf ? m.stemGod : m.branchGod);
  let text = wantGood ? MONTH_GOOD[GROUP_OF[god]] : MONTH_BAD[GROUP_OF[god]];
  if (m.rel && m.rel.pos === 'day') {
    if (!wantGood && m.rel.rel === 'chung') text += '. 태어난 날 자리와 부딪히는 달이라 가까운 관계와 집에 변화가 생기기 쉬워요';
    if (wantGood && m.rel.rel === 'hap') text += '. 태어난 날 자리와 손을 잡는 달이라 가까운 사람과의 사이도 따뜻해져요';
  }
  return text;
}

/** 두 달의 이유가 같으면 한 문장으로 합쳐요. */
function twoMonths(a: YearAnalysis, ms: MonthInfo[], wantGood: boolean) {
  const [x, y] = ms.map((m) => monthReason(a, m, wantGood));
  if (x === y) return `두 달 모두 ${x}.`;
  return `${ms[0].month}월에는 ${x}. ${ms[1].month}월에는 ${y}.`;
}

function section7(a: YearAnalysis): Section {
  const sorted = [...a.months].sort((x, y) => y.flow - x.flow || x.month - y.month);
  const best = sorted.slice(0, 2).sort((x, y) => x.month - y.month);
  const worst = sorted.slice(-2).sort((x, y) => x.month - y.month);
  const seasons = (Object.keys(SEASON_MONTHS) as Season[])
    .map((k) => ({ k, avg: SEASON_MONTHS[k].reduce((t, m) => t + a.months[m - 1].flow, 0) / 3 }))
    .sort((x, y) => y.avg - x.avg);
  return {
    title: '좋은 달과 조심할 달',
    body: [
      `가장 기운이 좋은 달은 ${monthList(best.map((m) => m.month))}이에요. ` +
        twoMonths(a, best, true) +
        ' 중요한 시작, 고백, 계약은 이 두 달에 맞춰 보세요.',
      `조심할 달은 ${monthList(worst.map((m) => m.month))}이에요. ` +
        twoMonths(a, worst, false) +
        ' 이때는 새로 벌이기보다 지키는 쪽을 택하세요.',
      `${SEASON_GOOD[seasons[0].k]} ${SEASON_BAD[seasons[3].k]} 달마다의 자세한 흐름은 '1월~12월 월별 상세'에서 볼 수 있어요.`,
    ],
  };
}

function section8(a: YearAnalysis): Section {
  return { title: '올해의 행동 지침', body: [ACTION[GROUP_OF[a.stemGod]][a.ageGroup] + ' ' + STRENGTH_CLOSING[a.strength]] };
}

export function overallFlow(a: YearAnalysis): OverallFlow {
  const sections = [section1, section2, section3, section4, section5, section6, section7, section8].map((f) => f(a));
  const line = CHARACTER_LINE[a.grade][(a.saju.dayStem + a.saju.day.branch) % 2];
  return { sections, characterLine: line };
}

/** 글자 수 (빈칸 포함) */
export const flowLength = (f: OverallFlow) =>
  f.sections.reduce((s, x) => s + x.title.length + x.body.join(' ').length, 0) + f.characterLine.length;
