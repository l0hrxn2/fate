// 오늘의 운세 (A 방식: 규칙을 코드로 저장하고, 기기에서 바로 계산해요)
//
// 1) 내 사주의 강약(신강/신약)을 재요.
// 2) 강약에 따라 나에게 좋은 오행(용신·희신)과 조심할 오행(기신)을 정해요.
// 3) 오늘의 일진(천간·지지)과 이번 달의 월운이 나에게 좋은지 따져 등급을 매겨요.
// 4) 오늘의 주제(십성), 사건(합·충·형), 특별한 날(신살)을 더해 문장을 조립해요.
// 같은 날 같은 사람은 늘 같은 결과가 나와요.
import {
  ELEMENTS, ELEMENT_KO, branchElement, computeSaju, elementRelation, stemElement,
  type Element, type Pillar, type SajuResult,
} from './saju';

/* ───────── 기본 판단 ───────── */

export type TenGod =
  | 'bigyeon' | 'geopjae' | 'siksin' | 'sanggwan' | 'pyeonjae'
  | 'jeongjae' | 'pyeongwan' | 'jeonggwan' | 'pyeonin' | 'jeongin';

/** 내 일간 기준으로 다른 천간이 어떤 십성인지 */
export function tenGod(myStem: number, otherStem: number): TenGod {
  const rel = elementRelation(stemElement(myStem), stemElement(otherStem));
  const samePol = myStem % 2 === otherStem % 2;
  switch (rel) {
    case 'same': return samePol ? 'bigyeon' : 'geopjae';
    case 'gives': return samePol ? 'siksin' : 'sanggwan';
    case 'controls': return samePol ? 'pyeonjae' : 'jeongjae';
    case 'controlled': return samePol ? 'pyeongwan' : 'jeonggwan';
    case 'receives': return samePol ? 'pyeonin' : 'jeongin';
  }
}

/** 신강/신약. 월지는 3배, 일지는 1.5배로 쳐요. */
export function chartStrength(saju: SajuResult) {
  const me = stemElement(saju.dayStem);
  const helps = (e: Element) => {
    const r = elementRelation(me, e);
    return r === 'same' || r === 'receives';
  };
  const parts: [Element, number][] = [
    [stemElement(saju.year.stem), 1], [branchElement(saju.year.branch), 1],
    [stemElement(saju.month.stem), 1], [branchElement(saju.month.branch), 3],
    [branchElement(saju.day.branch), 1.5],
  ];
  if (saju.hour) parts.push([stemElement(saju.hour.stem), 1], [branchElement(saju.hour.branch), 1]);
  const total = parts.reduce((s, [, w]) => s + w, 0);
  const support = parts.reduce((s, [e, w]) => s + (helps(e) ? w : 0), 0);
  const ratio = support / total;
  return { strong: ratio >= 0.5, ratio };
}

export type Favor = 2 | 1 | 0 | -1 | -2;

/** 오행마다 나에게 얼마나 좋은지(+2 용신 … −2 기신) */
export function elementFavor(saju: SajuResult): Record<Element, Favor> {
  const { strong } = chartStrength(saju);
  const me = stemElement(saju.dayStem);
  const table = strong
    ? { gives: 2, controls: 2, controlled: 1, same: -2, receives: -2 }
    : { receives: 2, same: 2, gives: -1, controls: -2, controlled: -2 };
  const out = {} as Record<Element, Favor>;
  for (const e of ELEMENTS) out[e] = table[elementRelation(me, e)] as Favor;
  return out;
}

/* ───────── 사건(합·충·형)과 신살 ───────── */

export type BranchEvent = 'chung' | 'hap' | 'hyeong' | 'samhap' | 'none';

const SELF_PUNISH = new Set([4, 6, 9, 11]); // 辰午酉亥
const PUNISH_PAIRS = [[2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7], [0, 3]];

export function branchEvent(a: number, b: number): BranchEvent {
  if (Math.abs(a - b) === 6) return 'chung';
  if ((a + b) % 12 === 1) return 'hap';
  if (a === b) return SELF_PUNISH.has(a) ? 'hyeong' : 'none';
  if (PUNISH_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return 'hyeong';
  if (a % 4 === b % 4) return 'samhap';
  return 'none';
}

const EVENT_ORDER: BranchEvent[] = ['chung', 'hap', 'hyeong', 'samhap'];

type PillarKey = 'day' | 'month' | 'hour' | 'year';
const PILLAR_AREA: Record<PillarKey, string> = {
  day: '나 자신과 가장 가까운 사람',
  month: '일터나 학교 같은 바깥 활동',
  hour: '앞으로의 계획과 아랫사람',
  year: '가족과 오래된 인연',
};

/** 오늘 지지와 내 네 지지 중 가장 센 관계 하나 */
export function strongestEvent(saju: SajuResult, todayBranch: number): { event: BranchEvent; pillar: PillarKey | null } {
  const mine: [PillarKey, Pillar | null][] = [['day', saju.day], ['month', saju.month], ['hour', saju.hour], ['year', saju.year]];
  for (const ev of EVENT_ORDER) {
    for (const [k, p] of mine) if (p && branchEvent(p.branch, todayBranch) === ev) return { event: ev, pillar: k };
  }
  return { event: 'none', pillar: null };
}

export type Sinsal = 'gwiin' | 'dohwa' | 'yeokma' | 'none';

const GWIIN: number[][] = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [5, 3], [5, 3]];
const DOHWA = [9, 6, 3, 0]; // 인덱스: 일지 % 4 (申子辰=0, 巳酉丑=1, 寅午戌=2, 亥卯未=3)
const YEOKMA = [2, 11, 8, 5];

export function todaySinsal(saju: SajuResult, todayBranch: number): Sinsal {
  if (GWIIN[saju.dayStem].includes(todayBranch)) return 'gwiin';
  if (DOHWA[saju.day.branch % 4] === todayBranch) return 'dohwa';
  if (YEOKMA[saju.day.branch % 4] === todayBranch) return 'yeokma';
  return 'none';
}

/* ───────── 문장 ───────── */

export type Grade = 0 | 1 | 2 | 3 | 4; // 매우 좋음 … 조심
export const GRADE_LABEL = ['매우 좋음', '좋음', '보통', '주의', '조심'] as const;

interface ThemeText {
  name: string;
  hanja: string;
  keyword: string;
  title: { good: string; bad: string };
  intro: [string, string];
  /** 등급별 한 문장 (매우 좋음 → 조심) */
  grade: [string, string, string, string, string];
  love: { good: string; bad: string };
  work: { good: string; bad: string };
  money: { good: string; bad: string };
}

export const THEMES: Record<TenGod, ThemeText> = {
  bigyeon: {
    name: '비견', hanja: '比肩', keyword: '동료',
    title: { good: '든든한 내 편이 생기는 날', bad: '고집이 부딪히는 날' },
    intro: ['나와 꼭 닮은 기운이 들어오는 날이에요.', '오늘은 친구, 동료처럼 나와 비슷한 사람이 주인공이에요.'],
    grade: [
      '마음 맞는 사람과 힘을 합치면 혼자서는 못 할 일도 해내요.',
      '함께하는 사람 덕분에 일이 한결 가벼워져요.',
      '혼자 해도, 함께 해도 무난한 하루예요.',
      '내 생각만 옳다고 느끼기 쉬워요. 한 번 더 들어 주세요.',
      '경쟁심에 서로 날이 서기 쉬워요. 오늘은 양보가 이기는 길이에요.',
    ],
    love: { good: '친구 같은 편안함이 깊어지는 날이에요. 함께할 취미를 찾아보세요.', bad: '서로 지지 않으려다 다투기 쉬워요. "너는 어때?" 한마디가 좋아요.' },
    work: { good: '협업이 잘 풀려요. 혼자 끙끙대던 일을 나눠 보세요.', bad: '역할이 겹쳐 신경전이 생길 수 있어요. 담당을 분명히 하세요.' },
    money: { good: '함께 쓰는 돈이 즐거움으로 돌아와요.', bad: '친구 따라 쓰는 돈이 커져요. 더치페이를 권해요.' },
  },
  geopjae: {
    name: '겁재', hanja: '劫財', keyword: '경쟁',
    title: { good: '승부욕이 힘이 되는 날', bad: '지갑과 마음을 지켜야 하는 날' },
    intro: ['나와 비슷하지만 결이 다른 기운이 경쟁하듯 들어와요.', '오늘은 경쟁과 승부욕이 주제예요.'],
    grade: [
      '경쟁 속에서 실력이 확 드러나요. 도전해 볼 만한 날이에요.',
      '의욕이 넘쳐요. 그 힘을 운동이나 일에 쏟으면 좋아요.',
      '이기고 싶은 마음이 들지만 무리할 필요는 없어요.',
      '남에게 휩쓸려 결정하기 쉬워요. 내 기준을 확인하세요.',
      '빼앗기거나 손해 보기 쉬운 날이에요. 큰 결정은 미뤄 두세요.',
    ],
    love: { good: '솔직하게 마음을 표현하면 통하는 날이에요.', bad: '질투가 고개를 들어요. 확인보다 믿음이 관계를 지켜요.' },
    work: { good: '경쟁 상황에서 집중력이 올라가요.', bad: '공을 다투다 관계가 상할 수 있어요. 성과는 나눠 가지세요.' },
    money: { good: '함께 노력한 일에서 몫이 돌아와요.', bad: '돈이 새기 쉬워요. 빌려주거나 보증은 피하세요.' },
  },
  siksin: {
    name: '식신', hanja: '食神', keyword: '즐거움',
    title: { good: '즐거움이 샘솟는 날', bad: '늘어지기 쉬운 날' },
    intro: ['내 기운이 부드럽게 흘러나가는 날이에요.', '오늘은 먹고, 만들고, 즐기는 것이 주제예요.'],
    grade: [
      '좋아하는 일을 할수록 운이 더 붙어요. 작품이나 결과물이 빛나요.',
      '마음에 여유가 생겨요. 손재주와 말솜씨가 살아나요.',
      '소소한 즐거움을 챙기기 좋은 무난한 하루예요.',
      '편한 것만 찾다 할 일을 미루기 쉬워요.',
      '먹고 쉬는 데 너무 빠지면 몸이 무거워져요. 적당히가 중요해요.',
    ],
    love: { good: '함께 맛있는 걸 먹으면 마음이 가까워져요.', bad: '편한 사이일수록 무심해지기 쉬워요. 작은 표현을 챙기세요.' },
    work: { good: '아이디어가 술술 나와요. 메모장을 가까이 두세요.', bad: '집중이 흩어지기 쉬워요. 짧게 끊어서 일해 보세요.' },
    money: { good: '취미나 재능이 작은 수입으로 이어질 힌트가 보여요.', bad: '먹고 노는 데 쓰는 돈이 커져요. 예산을 정해 두세요.' },
  },
  sanggwan: {
    name: '상관', hanja: '傷官', keyword: '표현',
    title: { good: '재치가 번뜩이는 날', bad: '말 한마디를 조심할 날' },
    intro: ['표현하는 힘이 날카롭게 살아나는 날이에요.', '오늘은 말과 표현, 틀을 깨는 생각이 주제예요.'],
    grade: [
      '남다른 아이디어가 인정받아요. 발표나 창작에 최고의 날이에요.',
      '재치와 감각이 빛나요. 새로운 방식을 시도해 보세요.',
      '하고 싶은 말이 많아지는 날이에요. 골라서 말하면 무난해요.',
      '날카로운 말이 오해를 부를 수 있어요. 보내기 전에 한 번 더 읽어요.',
      '윗사람이나 규칙과 부딪히기 쉬워요. 오늘은 말을 아끼세요.',
    ],
    love: { good: '나만의 매력이 돋보여요. 평소와 다른 스타일도 좋아요.', bad: '농담이 상처가 될 수 있어요. 칭찬을 한 스푼 더 넣어 주세요.' },
    work: { good: '기존 방식의 허점을 찾아 더 나은 길을 제안할 수 있어요.', bad: '지적은 대안과 함께 하세요. 그래야 내 말이 힘을 가져요.' },
    money: { good: '감각을 살린 소비가 만족스러워요.', bad: '꾸미는 데 돈이 나가기 쉬워요. 충동구매를 조심하세요.' },
  },
  pyeonjae: {
    name: '편재', hanja: '偏財', keyword: '기회',
    title: { good: '기회가 굴러오는 날', bad: '욕심을 다스려야 하는 날' },
    intro: ['내가 다룰 수 있는 큰 기운이 들어오는 날이에요.', '오늘은 기회, 바깥 활동, 큰돈의 흐름이 주제예요.'],
    grade: [
      '뜻밖의 기회가 찾아와요. 들어온 제안은 꼭 들어 보세요.',
      '활동 반경이 넓어지고, 새로운 사람에게서 운이 와요.',
      '바쁘게 움직이는 만큼 거두는 무난한 하루예요.',
      '일을 크게 벌이기 쉬워요. 뒷정리를 생각하고 움직이세요.',
      '욕심이 앞서면 손해로 돌아와요. 오늘은 지키는 쪽을 택하세요.',
    ],
    love: { good: '새로운 만남의 기운이 있어요. 평소 안 가던 곳에 가 보세요.', bad: '여러 사람에게 마음이 흩어질 수 있어요. 지금 곁의 사람에게 집중하세요.' },
    work: { good: '영업, 협상, 바깥 활동에 운이 따라요.', bad: '여러 일을 동시에 잡다 놓치기 쉬워요. 우선순위를 정하세요.' },
    money: { good: '뜻밖의 수입이나 할인 운이 있어요.', bad: '투자나 큰 지출은 하루 더 생각해 보세요.' },
  },
  jeongjae: {
    name: '정재', hanja: '正財', keyword: '성실',
    title: { good: '차곡차곡 쌓이는 날', bad: '꼼꼼함이 필요한 날' },
    intro: ['안정적으로 거두는 기운이 들어오는 날이에요.', '오늘은 성실함, 정리, 꾸준한 돈이 주제예요.'],
    grade: [
      '성실하게 해 온 만큼 확실히 돌아와요. 마무리에 최고의 날이에요.',
      '계획대로 흘러가요. 미뤄 둔 정리를 하기 좋아요.',
      '평소처럼 차근차근 하면 되는 무난한 하루예요.',
      '작은 실수가 숫자로 드러나기 쉬워요. 한 번 더 확인하세요.',
      '아끼려다 더 큰 걸 놓칠 수 있어요. 꼭 필요한 곳엔 쓰세요.',
    ],
    love: { good: '작은 약속을 지키는 모습이 큰 신뢰가 돼요.', bad: '현실적인 이야기만 하다 서운해질 수 있어요. 마음도 표현하세요.' },
    work: { good: '마감과 정리에 강한 날이에요. 끝내지 못한 일을 마무리하세요.', bad: '서류와 숫자를 꼼꼼히 확인하세요.' },
    money: { good: '작은 저축을 시작하기 좋은 날이에요.', bad: '자잘한 지출이 모여 커져요. 가계부를 확인하세요.' },
  },
  pyeongwan: {
    name: '편관', hanja: '偏官', keyword: '도전',
    title: { good: '위기가 기회가 되는 날', bad: '몸과 마음을 지켜야 하는 날' },
    intro: ['나를 강하게 단련시키는 기운이 들어오는 날이에요.', '오늘은 압박, 도전, 책임이 주제예요.'],
    grade: [
      '어려운 일을 해내며 한 단계 올라서요. 리더십이 빛나요.',
      '압박 속에서 실력이 드러나요. 도전해 볼 만해요.',
      '해야 할 일이 조금 많지만 무난히 넘길 수 있어요.',
      '예상 못 한 일이 생기기 쉬워요. 일정에 여유를 두세요.',
      '무리하면 탈이 나요. 오늘은 몸 컨디션을 1순위로 챙기세요.',
    ],
    love: { good: '든든하게 지켜 주는 모습이 매력으로 보여요.', bad: '상대의 말이 날카롭게 들릴 수 있어요. 오해부터 풀어 보세요.' },
    work: { good: '어려운 문제를 맡으면 오히려 인정받아요.', bad: '규칙과 절차를 꼼꼼히 지키면 탈이 없어요.' },
    money: { good: '책임을 맡은 만큼 보상이 따라와요.', bad: '갑자기 나갈 돈이 생길 수 있어요. 여유분을 확인하세요.' },
  },
  jeonggwan: {
    name: '정관', hanja: '正官', keyword: '인정',
    title: { good: '인정받는 날', bad: '틀에 갇히기 쉬운 날' },
    intro: ['나를 바르게 이끄는 기운이 들어오는 날이에요.', '오늘은 규칙, 책임, 인정이 주제예요.'],
    grade: [
      '노력이 눈에 띄어 칭찬과 기회가 함께 와요.',
      '약속과 예의를 지키면 운이 커져요. 보고나 면접에 좋아요.',
      '맡은 일을 정확히 하면 되는 무난한 하루예요.',
      '눈치를 보느라 하고 싶은 말을 삼키기 쉬워요.',
      '책임이 무겁게 느껴져요. 혼자 다 지려 하지 마세요.',
    ],
    love: { good: '믿음직한 모습이 매력으로 보여요. 관계를 약속하기 좋아요.', bad: '너무 원칙만 따지면 상대가 답답해할 수 있어요.' },
    work: { good: '윗사람의 눈에 들어요. 맡은 역할을 정확히 해내 보세요.', bad: '평가가 신경 쓰이는 날이에요. 결과보다 과정을 챙기세요.' },
    money: { good: '정해진 수입, 계약 관련 일이 순조로워요.', bad: '서명이나 계약은 꼼꼼히 읽고 하세요.' },
  },
  pyeonin: {
    name: '편인', hanja: '偏印', keyword: '직감',
    title: { good: '영감이 스치는 날', bad: '생각이 많아지는 날' },
    intro: ['독특한 방식으로 나를 채우는 기운이 들어오는 날이에요.', '오늘은 직감, 연구, 혼자만의 생각이 주제예요.'],
    grade: [
      '번뜩이는 직감이 정답이에요. 남다른 관점이 빛나요.',
      '공부와 연구에 몰입하기 좋아요. 나만의 방법이 통해요.',
      '혼자 생각할 시간이 필요한 무난한 하루예요.',
      '생각이 꼬리를 물어 결정이 늦어지기 쉬워요.',
      '괜한 의심과 걱정이 커질 수 있어요. 일찍 쉬어 주세요.',
    ],
    love: { good: '말보다 눈빛으로 통하는 날이에요.', bad: '혼자만의 시간이 필요하다고 솔직히 말해 주세요.' },
    work: { good: '기획, 연구, 공부에 몰입하기 좋아요.', bad: '정보가 너무 많아 헷갈려요. 하나만 골라 집중하세요.' },
    money: { good: '배움에 쓰는 돈은 아깝지 않아요.', bad: '정보는 많이 듣되, 결정은 천천히 하세요.' },
  },
  jeongin: {
    name: '정인', hanja: '正印', keyword: '도움',
    title: { good: '든든하게 채워지는 날', bad: '기대기만 하기 쉬운 날' },
    intro: ['나를 살려 주는 기운이 따뜻하게 들어오는 날이에요.', '오늘은 도움, 배움, 보살핌이 주제예요.'],
    grade: [
      '귀한 도움과 좋은 소식이 함께 와요. 시험, 문서 운이 좋아요.',
      '누군가의 조언이 큰 힘이 돼요. 배우기 좋은 날이에요.',
      '마음이 편안한 무난한 하루예요.',
      '도움을 기다리기만 하면 기회가 지나가요. 먼저 움직이세요.',
      '익숙한 것에만 머물기 쉬워요. 작은 변화 하나를 시도해 보세요.',
    ],
    love: { good: '따뜻한 보살핌을 주고받는 날이에요. 고맙다고 꼭 말해 주세요.', bad: '받기만 하면 상대가 지칠 수 있어요. 나도 먼저 챙겨 주세요.' },
    work: { good: '선배나 윗사람의 도움을 받기 좋아요. 모르면 물어보세요.', bad: '준비만 하다 시작이 늦어질 수 있어요.' },
    money: { good: '문서나 계약 관련 일이 순조로워요.', bad: '큰 결정은 다른 사람 의견을 들은 뒤에 하세요.' },
  },
};

export const EVENT_TEXT: Record<BranchEvent, { name: string; tag: string; delta: number; line: (area: string) => string }> = {
  chung: { name: '충', tag: '#변화', delta: -1.5, line: (a) => `오늘의 기운이 '${a}' 자리와 부딪혀요. 계획이 바뀌거나 이동이 생길 수 있어요. 여유를 두고 움직이세요.` },
  hap: { name: '육합', tag: '#인연', delta: 1, line: (a) => `오늘의 기운이 '${a}' 자리와 손을 잡아요. 그쪽에서 반가운 인연이나 협력이 생겨요.` },
  hyeong: { name: '형', tag: '#점검', delta: -1, line: (a) => `오늘의 기운이 '${a}' 자리를 건드려요. 작은 마찰이나 실수가 생기기 쉬우니 한 번 더 점검하세요.` },
  samhap: { name: '삼합', tag: '#한팀', delta: 0.5, line: (a) => `오늘의 기운이 '${a}' 자리와 같은 편이에요. 함께 움직이면 힘이 커져요.` },
  none: { name: '없음', tag: '', delta: 0, line: () => '' },
};

export const SINSAL_TEXT: Record<Sinsal, { name: string; tag: string; delta: number; line: string }> = {
  gwiin: { name: '천을귀인', tag: '#귀인', delta: 1, line: '귀인의 날이에요. 어려울 때 뜻밖의 사람이 도와줘요. 도움을 청하는 걸 망설이지 마세요.' },
  dohwa: { name: '도화', tag: '#인기', delta: 0, line: '도화의 날이에요. 매력이 돋보이고 사람들의 시선이 모여요. 외모나 첫인상에 신경 써 보세요.' },
  yeokma: { name: '역마', tag: '#이동', delta: 0, line: '역마의 날이에요. 이동, 외출, 여행 운이 있어요. 가만히 있기보다 움직이면 일이 풀려요.' },
  none: { name: '없음', tag: '', delta: 0, line: '' },
};

const GRADE_ADVICE: [string, string][] = [
  ['미뤄 둔 중요한 일을 오늘 시작해 보세요.', '오늘 받은 좋은 기운을 주변에도 나눠 보세요.'],
  ['작은 목표 하나를 정하고 해내 보세요.', '먼저 연락하고 먼저 웃어 보세요.'],
  ['평소 루틴을 지키는 것만으로 충분해요.', '물 한 잔, 짧은 산책으로 리듬을 챙기세요.'],
  ['중요한 결정은 하루만 미뤄 보세요.', '일정 사이에 쉬는 시간을 꼭 넣어 두세요.'],
  ['오늘은 무리하지 말고 일찍 쉬어 주세요.', '말과 행동을 한 박자 늦추면 탈이 없어요.'],
];

/* ───────── 행운 ───────── */

const ELEMENT_LUCK: Record<Element, { color: string; direction: string; numbers: [number, number]; items: [string, string] }> = {
  wood: { color: '초록', direction: '동쪽', numbers: [3, 8], items: ['작은 화분', '나무 소품'] },
  fire: { color: '빨강', direction: '남쪽', numbers: [2, 7], items: ['따뜻한 차', '향초'] },
  earth: { color: '노랑', direction: '가운데', numbers: [5, 10], items: ['도자기 컵', '고구마 간식'] },
  metal: { color: '흰색', direction: '서쪽', numbers: [4, 9], items: ['은색 액세서리', '동전 지갑'] },
  water: { color: '남색', direction: '북쪽', numbers: [1, 6], items: ['물 한 병', '파란 펜'] },
};

/* ───────── 조립 ───────── */

/** 날짜와 칸마다 따로 뽑는 숫자. 같은 날 같은 사람은 늘 같아요. */
function hash(...xs: number[]) {
  let h = 2166136261;
  for (const x of xs) {
    h ^= x + 0x9e3779b9;
    h = Math.imul(h, 16777619);
    h ^= h >>> 13;
  }
  return h >>> 0;
}

export interface DailyFortune {
  today: Pillar;
  monthPillar: Pillar;
  god: TenGod;
  theme: ThemeText;
  grade: Grade;
  gradeLabel: string;
  score: number;
  title: string;
  summary: string;
  event: BranchEvent;
  eventLine: string;
  sinsal: Sinsal;
  sinsalLine: string;
  love: string;
  work: string;
  money: string;
  advice: string;
  tags: string[];
  strong: boolean;
  goodElements: Element[];
  lucky: { element: Element; color: string; direction: string; number: number; item: string };
}

function kstYmd(now: Date) {
  const k = new Date(now.getTime() + 9 * 3600e3);
  return { y: k.getUTCFullYear(), m: k.getUTCMonth() + 1, d: k.getUTCDate() };
}

export function dailyFortune(saju: SajuResult, now = new Date()): DailyFortune {
  const { y, m, d } = kstYmd(now);
  const todaySaju = computeSaju({ calendar: 'solar', year: y, month: m, day: d, hour: 12, minute: 0, gender: 'f' });
  const today = todaySaju.day;
  const monthPillar = todaySaju.month;
  const dayIndex = Math.floor((now.getTime() + 9 * 3600e3) / 86400e3);
  const seed = saju.dayStem * 12 + saju.day.branch;
  const pick = <T,>(arr: readonly T[], salt: number) => arr[hash(dayIndex, seed, salt) % arr.length];

  const { strong } = chartStrength(saju);
  const favor = elementFavor(saju);

  // 운의 흐름: 오늘(일진) 천간·지지는 1배, 이번 달(월운)은 0.5배
  const { event, pillar } = strongestEvent(saju, today.branch);
  const sinsal = todaySinsal(saju, today.branch);
  const flow =
    favor[stemElement(today.stem)] + favor[branchElement(today.branch)] +
    0.5 * (favor[stemElement(monthPillar.stem)] + favor[branchElement(monthPillar.branch)]) +
    EVENT_TEXT[event].delta + SINSAL_TEXT[sinsal].delta;
  const grade: Grade = flow >= 3 ? 0 : flow >= 1 ? 1 : flow > -1 ? 2 : flow > -3 ? 3 : 4;
  const score = Math.max(30, Math.min(98, Math.round(62 + flow * 5.5) + (hash(dayIndex, seed, 9) % 5) - 2));

  const god = tenGod(saju.dayStem, today.stem);
  const t = THEMES[god];
  const good = grade <= 2;
  const side = good ? 'good' : 'bad';

  const goodElements = ELEMENTS.filter((e) => favor[e] > 0).sort((a, b) => favor[b] - favor[a]);
  const best = goodElements.filter((e) => favor[e] === favor[goodElements[0]]);
  const luckEl = pick(best, 7);
  const L = ELEMENT_LUCK[luckEl];

  return {
    today, monthPillar, god, theme: t, grade, gradeLabel: GRADE_LABEL[grade], score,
    title: t.title[side],
    summary: `${pick(t.intro, 1)} ${t.grade[grade]}`,
    event,
    eventLine: pillar ? EVENT_TEXT[event].line(PILLAR_AREA[pillar]) : '',
    sinsal,
    sinsalLine: SINSAL_TEXT[sinsal].line,
    love: t.love[side],
    work: t.work[side],
    money: t.money[side],
    advice: pick(GRADE_ADVICE[grade], 2),
    tags: [`#${t.keyword}`, `#${GRADE_LABEL[grade].replace(' ', '')}`, EVENT_TEXT[event].tag, SINSAL_TEXT[sinsal].tag].filter(Boolean),
    strong,
    goodElements,
    lucky: { element: luckEl, color: L.color, direction: L.direction, number: pick(L.numbers, 3), item: pick(L.items, 4) },
  };
}

export const elementNames = (els: Element[]) => els.map((e) => ELEMENT_KO[e]).join('·');
