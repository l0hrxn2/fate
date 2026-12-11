// 2027 신년운세: 올해 전체 흐름 (7단락, 약 3,000자)
// 결론을 먼저 말하고(1), 이유를 풀고(2), 생활에서 달라지는 것(3)과 시간 순서의 흐름(4)을 보여 준 뒤,
// 큰 흐름(5), 행운(6), 할 일(7)로 마무리해요. 원리 설명(합·충 같은 말)은 쓰지 않아요.
import { josa } from './josa';
import { branchElement, pillarKo, pillarName, stemElement, type Element } from './saju';
import { GROUP_OF, branchGod, type Group } from './fortune-areas';
import { tenGod } from './fortune';
import { type MonthInfo, type YearAnalysis } from './newyear';
import {
  ACTION, AREA, BEFORE_DAEUN, BIRTH_SEASON, CHARACTER_LINE, DAEUN_CHANGE_NEXT, DAEUN_CHANGE_THIS,
  DAEUN_GROUP, DAEUN_HALF_THEME, DAEUN_REL, DAEUN_SYNERGY, DO_GROUP, DO_LOVE, DO_LUCKY, DO_STRENGTH,
  DONT_GROUP, DONT_REL, EARTH_STATE, FIRE_STATE, FIRST_HALF, FULL_SAMHAP, GWIIN_YEAR, HWAGAE_YEAR,
  LOVE_STAR, LUCKY_ELEMENT, MONTH_SEASON, MOOD_TEXT, NEW_GROUP, NO_YEAR_SINSAL, OPENING,
  QUIET_YEAR, REL_TEXT, SAMHAP_TAIL, SECOND_HALF, START_TEXT, STEM_REL_TEXT, STRENGTH_CLOSING, STRENGTH_TEXT,
  SUMMARY_FIRST, SUMMARY_MONTHS, SUMMARY_SECOND, SUMMER_TEXT,
  SEASON_NOTE, SEASON_REL_NOTE, TRANSITION, YEAR_ENERGY, type Band, type Trend,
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

const good = (n: number) => n > 0;

/** 나에게 가장 좋은 오행. 같은 점수면 올해 들어오지 않는 기운(불·흙이 아닌 것)을 먼저 골라요. */
export function luckyElement(a: YearAnalysis): Element {
  const order: Element[] = ['water', 'metal', 'wood', 'fire', 'earth'];
  return order.reduce((best, e) => (a.favor[e] > a.favor[best] ? e : best), order[0]);
}

/** 연인의 기운(남성은 재성, 여성은 관성)이 올해 언제 들어오는지 */
function loveTiming(a: YearAnalysis): '상반기' | '하반기' | '한 해 내내' | null {
  const love: Group = a.gender === 'm' ? 'jaeseong' : 'gwanseong';
  const s = GROUP_OF[a.stemGod] === love;
  const b = GROUP_OF[a.branchGod] === love;
  return s && b ? '한 해 내내' : s ? '상반기' : b ? '하반기' : null;
}

/* ───────── 1. 올해는 어떤 해? ───────── */

function section1(a: YearAnalysis): Section {
  const sorted = [...a.months].sort((x, y) => y.flow - x.flow || x.month - y.month);
  const worst = sorted[11];
  const summary =
    SUMMARY_FIRST[good(a.favor[stemElement(a.pillar.stem)]) ? 0 : 1] + ', ' +
    SUMMARY_SECOND[good(a.favor[branchElement(a.pillar.branch)]) ? 0 : 1] + ' ' +
    SUMMARY_MONTHS(sorted[0].month, worst.month, worst.flow < 0);
  return { title: '올해는 어떤 해?', body: [OPENING[a.saju.dayStem][a.grade], summary] };
}

/* ───────── 2. 왜 그런 해일까 ───────── */

function section2(a: YearAnalysis): Section {
  const me = a.saju.dayStem;
  const body = [
    YEAR_ENERGY[me],
    STRENGTH_TEXT[me][a.strength],
    BIRTH_SEASON[me][a.birthSeason],
    MOOD_TEXT[a.saju.mood],
    FIRE_STATE[a.fireState][good(a.favor.fire) ? 0 : 1] + ' ' + EARTH_STATE[a.earthState][good(a.favor.earth) ? 0 : 1],
  ];
  for (const g of a.newGroups) body.push(NEW_GROUP[g]);
  return { title: '왜 그런 해일까', body };
}

/* ───────── 3. 올해 달라지는 것 ───────── */

function section3(a: YearAnalysis): Section {
  const body: string[] = [];
  const shown = a.branchRels.filter((r) => r.rel !== 'none').slice(0, 2);
  shown.forEach((r, i) => {
    if (r.rel === 'none') return;
    const area = josa(AREA[r.pos], '이에요', '예요');
    const lead = i === 0
      ? `이런 기운은 올해 생활 곳곳에서 드러나요. 가장 크게 움직이는 곳은 ${area}.`
      : `두 번째로 눈여겨볼 곳은 ${area}.`;
    let text = `${lead} ${REL_TEXT[r.rel][r.pos]}`;
    if (r.rel === 'samhap') text += ' ' + SAMHAP_TAIL[good(a.favor.wood) ? 0 : 1];
    body.push(text);
  });
  if (a.fullSamhap) body.push(FULL_SAMHAP);

  const stems = a.stemRels.slice(0, 2).map((r) => STEM_REL_TEXT[r.rel][r.pos]);
  if (!shown.length) {
    if (stems.length) body.push(stems.map((s) => s.replace(/^그리고 /, '')).join(' '));
    else body.push(QUIET_YEAR);
  } else if (stems.length) {
    body.push(stems.join(' '));
  }

  const love = loveTiming(a);
  if (love) body.push(LOVE_STAR(love, a.strength === 'weak'));
  return { title: '올해 달라지는 것', body };
}

/* ───────── 4. 한 해의 흐름 ───────── */

function bandOf(ms: MonthInfo[]): Band {
  const avg = ms.reduce((s, m) => s + m.flow, 0) / ms.length;
  return avg >= 1 ? 'good' : avg <= -1 ? 'bad' : 'mid';
}

/** 그 기간을 대표하는 기운: 좋을 땐 가장 좋은 달의 더 좋은 글자, 나쁠 땐 가장 나쁜 달의 더 나쁜 글자 */
function groupOf(a: YearAnalysis, ms: MonthInfo[], band: Band): Group {
  const pick = band === 'bad'
    ? ms.reduce((x, y) => (y.flow < x.flow ? y : x))
    : band === 'good' ? ms.reduce((x, y) => (y.flow > x.flow ? y : x)) : ms[0];
  const sf = a.favor[stemElement(pick.pillar.stem)];
  const bf = a.favor[branchElement(pick.pillar.branch)];
  const useStem = band === 'bad' ? sf <= bf : sf >= bf;
  return GROUP_OF[useStem ? pick.stemGod : pick.branchGod];
}

/** 달마다 한 문장씩, 중요한 것부터 골라요. (숫자가 작을수록 중요) 달은 계절의 말로 불러요. */
function seasonNotes(a: YearAnalysis): Map<number, { rank: number; text: string }> {
  const notes = new Map<number, { rank: number; text: string }>();
  const put = (m: number, rank: number, text: string) => {
    const cur = notes.get(m);
    if (!cur || rank < cur.rank) notes.set(m, { rank, text });
  };
  // 한여름(7월)은 단락 첫머리에서 이미 부르니 '이 무렵'으로 받아요.
  const s = (m: number) => (m === 7 ? '이 무렵' : MONTH_SEASON[m - 1]);
  const sorted = [...a.months].sort((x, y) => y.flow - x.flow || x.month - y.month);
  const [best, second] = sorted;
  const worst = sorted[11];
  const low = sorted[10];
  put(best.month, 0, SEASON_NOTE.best(s(best.month)));
  if (worst.flow < 0) put(worst.month, 1, SEASON_NOTE.worst(s(worst.month)));
  for (const m of a.months) {
    if (m.gwiin) put(m.month, 2, SEASON_NOTE.gwiin(s(m.month)));
    if (m.dohwa) put(m.month, 3, SEASON_NOTE.dohwa(s(m.month)));
    if (m.yeokma) put(m.month, 4, SEASON_NOTE.yeokma(s(m.month)));
  }
  if (second.flow > 0) put(second.month, 5, SEASON_NOTE.second(s(second.month)));
  if (low.flow < 0) put(low.month, 6, SEASON_NOTE.low(s(low.month)));
  for (const m of a.months) {
    const note = m.rel && (m.rel.pos === 'day' || m.rel.pos === 'month') ? SEASON_REL_NOTE[m.rel.rel] : undefined;
    if (note && m.rel) put(m.month, 7, note(s(m.month), AREA[m.rel.pos]));
  }
  return notes;
}

/** 연초(1~2월) · 봄부터 초여름(3~6월) · 한여름(7~8월) · 가을부터 연말(9~12월) */
const CHUNKS = [[1, 2], [3, 4, 5, 6], [7, 8], [9, 10, 11, 12]];
const avgFlow = (ms: MonthInfo[]) => ms.reduce((s, m) => s + m.flow, 0) / ms.length;

function section4(a: YearAnalysis): Section {
  const me = a.saju.dayStem;
  const notes = seasonNotes(a);
  let prev = 0;
  const body = CHUNKS.map((range, i) => {
    const ms = range.map((m) => a.months[m - 1]);
    const avg = avgFlow(ms);
    // 그 시기를 여는 글과, 그 글이 좋은 쪽인지
    let lead: string;
    let leadGood: boolean;
    if (i === 0 || i === 2) {
      const band = bandOf(ms);
      lead = (i === 0 ? START_TEXT : SUMMER_TEXT)[groupOf(a, ms, band)][band];
      leadGood = band !== 'bad';
    } else if (i === 1) {
      leadGood = good(a.favor[stemElement(a.pillar.stem)]);
      lead = FIRST_HALF[me][leadGood ? 0 : 1].replace(/^상반기에는 /, '봄부터 초여름까지는 ');
    } else {
      leadGood = good(a.favor[branchElement(a.pillar.branch)]);
      lead = SECOND_HALF[me][leadGood ? 0 : 1]
        .replace('하반기에는 뒷글자 미(未)의 흙 기운이 커', '가을부터 연말까지는 흙의 기운이 짙어');
    }
    const parts: string[] = [];
    if (i > 0) {
      const d = avg - prev;
      const trend: Trend = d >= 0.8 ? (leadGood ? 'up' : 'upSoft') : d <= -0.8 ? (leadGood ? 'downSoft' : 'down') : 'same';
      parts.push(TRANSITION[i - 1][trend]);
    }
    prev = avg;
    parts.push(lead);
    const picked = range
      .flatMap((m) => {
        const n = notes.get(m);
        return n ? [{ m, ...n }] : [];
      })
      .sort((x, y) => x.rank - y.rank)
      .slice(0, 2)
      .sort((x, y) => x.m - y.m)
      .map((n) => n.text);
    return [...parts, ...picked].join(' ');
  });
  body[body.length - 1] += " 달마다의 자세한 흐름은 '1월~12월 월별 상세'에서 볼 수 있어요.";
  return { title: '한 해의 흐름', body };
}

/* ───────── 5. 10년 흐름 속의 올해 ───────── */

function section5(a: YearAnalysis): Section {
  const d = a.daeun;
  const title = '10년 흐름 속의 올해';
  if (!d.current || !a.daeunGod) return { title, body: ['조금 더 멀리서 보면, ' + BEFORE_DAEUN] };
  const startYear = new Date(d.current.t + 9 * 3600e3).getUTCFullYear();
  const name = `${pillarKo(d.current.pillar)}(${pillarName(d.current.pillar)})`;
  const dGood = a.daeunFavor >= 0;
  const yGood = a.grade <= 2;
  const firstHalf = a.year - startYear < 5;
  const halfGod = firstHalf ? tenGod(a.saju.dayStem, d.current.pillar.stem) : branchGod(a.saju.dayStem, d.current.pillar.branch);
  const body = [
    `조금 더 멀리서 보면, 지금 당신은 ${name} 대운 속에 있어요. 대운은 10년마다 바뀌는 큰 흐름이에요. 이번 대운은 ${startYear}년 무렵 시작해 ${startYear + 10}년 무렵까지 이어져요. ` +
      DAEUN_GROUP[GROUP_OF[a.daeunGod]][dGood ? 0 : 1] +
      ` 지금은 이 대운의 ${firstHalf ? '앞' : '뒤'} 5년이라, 그중에서도 '${DAEUN_HALF_THEME[GROUP_OF[halfGod]]}'의 기운이 더 크게 느껴지는 때예요.`,
    DAEUN_SYNERGY[yGood ? 0 : 1][dGood ? 0 : 1],
  ];
  const rel = DAEUN_REL[a.daeunRel];
  if (rel) body[1] += ' ' + rel;
  if (a.daeunChangeMonth) {
    const after = a.daeunChangeMonth >= 7 && d.next ? d.next : d.current;
    body.push(DAEUN_CHANGE_THIS(a.daeunChangeMonth, `${pillarKo(after.pillar)}(${pillarName(after.pillar)})`));
  } else if (d.changesNextYear) {
    body.push(DAEUN_CHANGE_NEXT);
  }
  return { title, body };
}

/* ───────── 6. 올해의 행운 ───────── */

function section6(a: YearAnalysis): Section {
  const body: string[] = [];
  if (a.gwiin) body.push(GWIIN_YEAR);
  if (a.hwagae) body.push(HWAGAE_YEAR);
  if (!body.length) body.push(NO_YEAR_SINSAL);
  body.push(LUCKY_ELEMENT[luckyElement(a)]);
  return { title: '올해의 행운', body };
}

/* ───────── 7. 이렇게 보내세요 ───────── */

function section7(a: YearAnalysis): Section {
  const sg = GROUP_OF[a.stemGod];
  const bg = GROUP_OF[a.branchGod];
  const dos = [DO_GROUP[sg][0], DO_GROUP[bg][1], DO_STRENGTH[a.strength], DO_LUCKY[luckyElement(a)]];
  if (loveTiming(a)) dos.push(DO_LOVE);

  const sf = a.favor[stemElement(a.pillar.stem)];
  const bf = a.favor[branchElement(a.pillar.branch)];
  const donts = [DONT_GROUP[sf <= bf ? sg : bg], DONT_REL[a.branchRels[0]?.rel ?? 'none']];
  if (!good(a.favor.fire)) donts.push('쉬는 날 없이 달리기');
  else if (!good(a.favor.earth)) donts.push('미루고 쌓아 두기');

  const uniq = (xs: string[]) => [...new Set(xs)];
  return {
    title: '이렇게 보내세요',
    body: [
      ACTION[sg][a.ageGroup] + ' ' + STRENGTH_CLOSING[a.strength],
      `✔ 올해 할 것: ${uniq(dos).join(' · ')}`,
      `✘ 올해 피할 것: ${uniq(donts).join(' · ')}`,
    ],
  };
}

export function overallFlow(a: YearAnalysis): OverallFlow {
  const sections = [section1, section2, section3, section4, section5, section6, section7].map((f) => f(a));
  const line = CHARACTER_LINE[a.grade][(a.saju.dayStem + a.saju.day.branch) % 2];
  return { sections, characterLine: line };
}

/** 글자 수 (빈칸 포함) */
export const flowLength = (f: OverallFlow) =>
  f.sections.reduce((s, x) => s + x.title.length + x.body.join(' ').length, 0) + f.characterLine.length;
