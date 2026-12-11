// 2027 신년운세: 1~12월 월별 상세 (달마다 250자 안팎)
// 달마다 그 달의 중심 기운 하나로 단락 하나를 쓰고, 그 달에만 있는 일을 한 문장 덧붙여요.
// 가장 빛나는 달·가장 조심할 달은 전체 흐름 1단락과 같은 달이 되도록 맞춰요.
import { GROUP_OF, type Group } from './fortune-areas';
import { type MonthInfo, type YearAnalysis } from './newyear';
import {
  M_AREA, M_AVOID, M_AVOID_SIDE, M_BEST, M_PARA, M_REST, M_SIDE_DAEUN, M_SIDE_DOHWA, M_SIDE_GWIIN,
  M_SIDE_LOVE, M_SIDE_REL, M_SIDE_YEOKMA, M_WORST, MARK, type MBand,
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

/** 여러 사람을 계산해 보고 좋음·보통·조심이 대략 3분의 1씩 되도록 정했어요. */
const bandOf = (flow: number): MBand => (flow >= 0.8 ? 'good' : flow > -2 ? 'mid' : 'bad');

type AvoidKey = keyof typeof M_AVOID_SIDE;

export function monthlyReadings(a: YearAnalysis): MonthReading[] {
  const sorted = [...a.months].sort((x, y) => y.flow - x.flow || x.month - y.month);
  const best = sorted[0].month;
  const worst = sorted[11];
  const love: Group = a.gender === 'm' ? 'jaeseong' : 'gwanseong';
  // 한 사람 안에서 같은 단락·문장이 되풀이되지 않게, 써 온 것을 기억해요.
  const used = new Set<string>();
  const take = <T,>(key: string, list: readonly T[]) => {
    const i = list.findIndex((_, j) => !used.has(`${key}:${j}`));
    const k = i < 0 ? 0 : i;
    used.add(`${key}:${k}`);
    return list[k];
  };
  /** 아직 쓰지 않은 것이 없으면 undefined */
  const fresh = <T,>(key: string, list: readonly T[]) => {
    const i = list.findIndex((_, j) => !used.has(`${key}:${j}`));
    if (i < 0) return undefined;
    used.add(`${key}:${i}`);
    return list[i];
  };

  return a.months.map((m: MonthInfo) => {
    let band = bandOf(m.flow);
    if (m.month === best && band === 'bad') band = 'mid';
    if (m.month === worst.month) band = worst.flow < 0 ? 'bad' : band === 'good' ? 'mid' : band;

    const para = take(`p:${m.stemGod}:${band}`, M_PARA[m.stemGod][band]);

    // 그 달에만 있는 일: 중요한 것 하나만
    let side: string | null = null;
    let avoidKey: AvoidKey | null = null;
    const rel = m.rel?.rel;
    const groups = [GROUP_OF[m.stemGod], GROUP_OF[m.branchGod]];
    if (a.daeunChangeMonth === m.month) side = M_SIDE_DAEUN;
    else if (m.gwiin && m.stemGod !== 'jeongin') side = M_SIDE_GWIIN[band];
    else if (m.dohwa) [side, avoidKey] = [M_SIDE_DOHWA[band], band === 'good' ? null : 'dohwa'];
    else if (m.yeokma) [side, avoidKey] = [M_SIDE_YEOKMA[band], band === 'good' ? null : 'yeokma'];
    else if (m.rel && rel && rel !== 'same' && rel !== 'none') {
      side = take(`r:${rel}`, M_SIDE_REL[rel])(M_AREA[m.rel.pos]);
      if (rel === 'chung' || rel === 'hyeong' || rel === 'wonjin') avoidKey = rel;
    } else if (groups.includes(love)) [side, avoidKey] = [M_SIDE_LOVE[band], band === 'bad' ? 'love' : null];

    // 올해 가장 빛나는(조심할) 달이면 단락 첫 문장 바로 뒤에 알려요.
    const lead = m.month === best ? M_BEST : m.month === worst.month ? (worst.flow < 0 ? M_WORST : M_REST) : '';
    const cut = para.b.indexOf('. ') + 1;
    const main = lead ? `${para.b.slice(0, cut)} ${lead}${para.b.slice(cut)}` : para.b;
    const body = side ? `${main} ${side}` : main;
    // 피할 일: 덧붙인 문장 쪽 것을 다 썼으면 그 달 기운 쪽으로
    const sideAvoid = avoidKey ? fresh(`a:${avoidKey}`, M_AVOID_SIDE[avoidKey]) : undefined;
    const avoid = sideAvoid ?? take(`a:${m.stemGod}`, M_AVOID[m.stemGod]);

    return { month: m.month, band, mark: MARK[band], headline: para.h, keywords: [...para.k], body, todo: para.d, avoid };
  });
}

/** 글자 수(공백 포함): 결론 한 줄 + 본문 + 할 일 + 피할 일 */
export const monthLength = (r: MonthReading) =>
  r.headline.length + r.body.length + r.todo.length + r.avoid.length;
