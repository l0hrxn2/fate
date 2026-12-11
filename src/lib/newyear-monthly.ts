// 2027 신년운세: 1~12월 월별 상세 (달마다 250~300자)
// 기운 표시(좋음·보통·조심) + 결론 한 줄 + 키워드 2개 + 본문 + 할 일·피할 일 한 줄씩.
// 가장 빛나는 달·가장 조심할 달은 전체 흐름 1단락과 같은 달이 되도록 맞춰요.
import { branchElement, stemElement } from './saju';
import { GROUP_OF, type Group } from './fortune-areas';
import { type MonthInfo, type YearAnalysis } from './newyear';
import {
  M_AGE, M_AREA, M_BEST, M_CLOSE, M_DO_SPECIAL, M_DAEUN, M_DO, M_DOHWA, M_DONT, M_DONT_REL, M_GOD, M_GWIIN, M_HEADLINE, M_KEYWORD,
  M_LOVE, M_OPEN, M_REL, M_REST, M_SEASON_TIP, M_SAME, M_TREND, M_UNDER, M_WORST, M_YEOKMA, MARK,
  type MBand, type MTheme,
} from './newyear-monthly-text';

export interface MonthReading {
  month: number;
  band: MBand;
  /** 좋음 · 보통 · 조심 */
  mark: string;
  headline: string;
  keywords: string[];
  body: string;
  todo: string;
  avoid: string;
}

/** 여러 사람을 계산해 보고 좋음·보통·조심이 대략 35% · 30% · 35%가 되도록 정했어요. */
const bandOf = (flow: number): MBand => (flow >= 0.8 ? 'good' : flow > -2 ? 'mid' : 'bad');
const favorBand = (f: number): MBand => (f > 0 ? 'good' : f < 0 ? 'bad' : 'mid');

const RANK: Record<MBand, number> = { good: 1, mid: 0, bad: -1 };

function themeOf(m: MonthInfo, band: MBand, lead: Group): MTheme {
  if (m.gwiin && band !== 'bad') return 'helper';
  if (m.dohwa) return 'love';
  if (m.rel?.rel === 'chung' && band !== 'good') return 'change';
  if (m.yeokma) return 'move';
  return lead;
}

export function monthlyReadings(a: YearAnalysis): MonthReading[] {
  const sorted = [...a.months].sort((x, y) => y.flow - x.flow || x.month - y.month);
  const best = sorted[0].month;
  const worst = sorted[11];
  const love: Group = a.gender === 'm' ? 'jaeseong' : 'gwanseong';
  // 같은 사람에게 같은 문장이 되풀이되지 않게, 이미 쓴 것은 건너뛰어요.
  const used = new Set<string>();
  const seen = new Map<string, number>();
  const nth = (key: string) => {
    const n = seen.get(key) ?? 0;
    seen.set(key, n + 1);
    return n;
  };
  /** 후보 가운데 아직 쓰지 않은 첫 번째. 다 썼으면 첫 번째를 다시 써요. */
  const fresh = (cands: string[]) => {
    const c = cands.find((x) => !used.has(x)) ?? cands[0];
    used.add(c);
    return c;
  };
  /** 아직 쓰지 않은 것이 없으면 빼요 */
  const freshOr = (cands: string[]) => {
    const c = cands.find((x) => !used.has(x));
    if (c) used.add(c);
    return c;
  };

  return a.months.map((m, i) => {
    let band = bandOf(m.flow);
    if (m.month === best && band === 'bad') band = 'mid';
    if (m.month === worst.month) band = worst.flow < 0 ? 'bad' : band === 'good' ? 'mid' : band;

    const sg = GROUP_OF[m.stemGod];
    const bg = GROUP_OF[m.branchGod];
    const sBand = favorBand(a.favor[stemElement(m.pillar.stem)]);
    const bBand = favorBand(a.favor[branchElement(m.pillar.branch)]);
    // 결론과 같은 쪽을 먼저 말해요: 좋은 달엔 더 좋은 글자, 조심할 달엔 더 나쁜 글자.
    const underFirst =
      sg !== bg && (band === 'good' ? RANK[bBand] > RANK[sBand] : band === 'bad' ? RANK[bBand] < RANK[sBand] : false);
    const theme = themeOf(m, band, underFirst ? bg : sg);
    const themes: MTheme[] = [theme, underFirst ? bg : sg, underFirst ? sg : bg];
    const headline = fresh(themes.flatMap((x) => M_HEADLINE[x][band]));
    const shown = themes.find((x) => M_HEADLINE[x][band].includes(headline)) ?? theme;
    const kw = M_KEYWORD[shown][band];
    const k = nth(`k:${shown}:${band}`) % kw.length;
    const keywords = [kw[k], kw[(k + 1) % kw.length]];

    const body: string[] = [];
    // 1. 지난달과 비교한 흐름
    if (i === 0) body.push(M_OPEN[band]);
    else {
      const d = m.flow - a.months[i - 1].flow;
      const t = d >= 1.5 ? 'up' : d <= -1.5 ? 'down' : 'same';
      const ts = M_TREND[t][band];
      body.push(fresh(ts));
    }
    // 2. 한 해 가운데 이 달의 자리
    if (m.month === best) body.push(M_BEST);
    else if (m.month === worst.month) body.push(worst.flow < 0 ? M_WORST : M_REST);
    // 3. 이 달에만 있는 일. 결론 한 줄의 주제가 된 것은 맨 앞에 둬요.
    const extra: string[] = [];
    if (a.daeunChangeMonth === m.month) extra.push(M_DAEUN);
    if (m.gwiin) extra.push(fresh(M_GWIIN[band]));
    if (m.dohwa) extra.push(M_DOHWA[band]);
    if (m.yeokma) extra.push(M_YEOKMA[band]);
    const relFns = m.rel ? M_REL[m.rel.rel as 'chung'] : undefined;
    // 자리(area)가 달라도 같은 틀의 문장은 한 번만 써요.
    const relIdx = relFns?.findIndex((_, j) => !used.has(`rel:${m.rel!.rel}:${j}`)) ?? -1;
    let relText: string | undefined;
    if (m.rel && relFns && relIdx >= 0) {
      used.add(`rel:${m.rel.rel}:${relIdx}`);
      relText = relFns[relIdx](M_AREA[m.rel.pos]);
    }
    if (relText) extra.push(relText);
    const loveText = (sg === love || bg === love) && !m.dohwa ? freshOr(M_LOVE[band]) : undefined;
    if (loveText) extra.push(loveText);
    const themeText =
      theme === 'helper' ? extra.find((x) => M_GWIIN[band].includes(x))
      : theme === 'love' ? M_DOHWA[band]
      : theme === 'change' ? relText
      : theme === 'move' ? M_YEOKMA[band] : undefined;
    if (themeText) body.push(themeText);
    // 4. 겉으로 드러나는 일(천간)과 속에서 흐르는 기운(지지)
    const godText = fresh(M_GOD[m.stemGod][sBand]);
    const underText = sg === bg ? M_SAME[sg] : fresh(M_UNDER[bg][bBand]);
    body.push(...(underFirst ? [underText, godText] : [godText, underText]));
    // 5. 나머지는 중요한 것부터, 달마다 250자 안팎이 될 때까지 채워요.
    // 이미 쓴 문장 표시는 실제로 넣을 때만 해요.
    const optional: (() => string | undefined)[] = [
      ...extra.filter((x) => x !== themeText).map((x) => () => x),
      () => freshOr([M_AGE[sg][a.ageGroup], M_AGE[bg][a.ageGroup]]),
      () => M_SEASON_TIP[i][band],
      () => freshOr(M_CLOSE[band]),
    ];
    for (const next of optional) {
      if (body.join(' ').length + headline.length >= 225) break;
      const x = next();
      if (x) body.push(x);
    }

    // 할 일 · 피할 일
    const doGroup = band === 'bad' ? (sBand === 'bad' ? sg : bg) : sBand === 'good' || bBand !== 'good' ? sg : bg;
    const special = [
      a.daeunChangeMonth === m.month ? M_DO_SPECIAL.daeun : '',
      m.gwiin && band !== 'bad' ? M_DO_SPECIAL.gwiin : '',
      m.dohwa && band !== 'bad' ? M_DO_SPECIAL.dohwa : '',
      m.yeokma && band === 'good' ? M_DO_SPECIAL.yeokma : '',
    ].filter(Boolean);
    const todo = fresh([...special, ...M_DO[doGroup][band], ...M_DO[doGroup === sg ? bg : sg][band]]);
    const r = m.rel?.rel;
    const dontGroup = bBand === 'bad' ? bg : sg;
    const avoid = fresh([
      ...(r === 'chung' || r === 'hyeong' || r === 'wonjin' ? M_DONT_REL[r] : []),
      ...M_DONT[dontGroup],
      ...M_DONT[dontGroup === sg ? bg : sg],
    ]);

    return { month: m.month, band, mark: MARK[band], headline, keywords, body: body.join(' '), todo, avoid };
  });
}

/** 글자 수(공백 포함): 결론 한 줄 + 본문 + 할 일 + 피할 일 */
export const monthLength = (r: MonthReading) =>
  r.headline.length + r.body.length + r.todo.length + r.avoid.length;
