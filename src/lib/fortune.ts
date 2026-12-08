// 오늘의 운세
// 1) 오늘 천간과 내 일간의 관계(십성 10가지)
// 2) 오늘 지지와 내 일지의 관계(합·삼합·충·같음·보통 5가지)
// 3) 내 사주에 없는 오행이 오늘 들어오는지
// 를 합쳐서 점수와 문구를 만들어요. 같은 날 같은 사람은 늘 같은 결과가 나와요.
import { ELEMENTS, ELEMENT_KO, elementRelation, stemElement, branchElement, todayPillar, type Element, type Pillar, type SajuResult } from './saju';

export type TenGod =
  | 'bigyeon' | 'geopjae' | 'siksin' | 'sanggwan' | 'pyeonjae'
  | 'jeongjae' | 'pyeongwan' | 'jeonggwan' | 'pyeonin' | 'jeongin';

interface TenGodText {
  name: string;
  hanja: string;
  title: string;
  base: number;
  summary: string[];
  love: string[];
  work: string[];
  money: string[];
  advice: string[];
}

export const TEN_GODS: Record<TenGod, TenGodText> = {
  bigyeon: {
    name: '비견', hanja: '比肩', title: '어깨를 나란히 하는 날', base: 70,
    summary: [
      '나와 꼭 닮은 기운이 들어와요. 혼자보다 함께일 때 힘이 나는 하루예요.',
      '내 편이 생기는 날이에요. 고민을 털어놓으면 생각보다 쉽게 풀려요.',
      '자신감이 차오르는 날이에요. 다만 고집도 함께 세지니 한 번 더 들어 주세요.',
    ],
    love: ['친구 같은 편안함이 설렘보다 커요. 같이 할 수 있는 취미를 찾아보세요.', '내 주장만 앞세우면 다툼이 생겨요. "너는 어때?" 한마디가 좋아요.'],
    work: ['협업이 잘 풀려요. 혼자 끙끙대던 일을 나눠 보세요.', '경쟁자가 눈에 들어오지만, 비교보다 내 속도를 지키는 게 이겨요.'],
    money: ['더치페이가 마음 편한 날이에요.', '친구 따라 사는 물건은 하루만 미뤄 보세요.'],
    advice: ['오늘은 "같이"라는 말을 자주 써 보세요.', '마음 맞는 사람에게 먼저 연락해 보세요.'],
  },
  geopjae: {
    name: '겁재', hanja: '劫財', title: '승부욕이 타오르는 날', base: 55,
    summary: [
      '비슷한 기운이 경쟁하듯 들어와요. 의욕은 넘치지만 부딪히기도 쉬워요.',
      '이기고 싶은 마음이 커지는 날이에요. 그 힘을 운동이나 일에 쓰면 좋아요.',
      '주변 사람에게 휩쓸리기 쉬운 날이에요. 내 기준을 한 번 더 확인하세요.',
    ],
    love: ['질투가 살짝 고개를 들어요. 확인보다 믿음이 관계를 지켜요.', '밀당보다 솔직함이 통하는 날이에요.'],
    work: ['경쟁 상황에서 집중력이 올라가요. 다만 동료와 공을 나누세요.', '맡은 일 이상을 욱여넣지 마세요. 오늘은 선택과 집중이에요.'],
    money: ['돈이 새기 쉬운 날이에요. 빌려주거나 큰 결제는 피하세요.', '충동구매 주의! 장바구니에 담고 내일 다시 보세요.'],
    advice: ['말다툼은 이겨도 남는 게 없어요. 한 박자 쉬어 가세요.', '땀 흘리는 운동으로 남는 힘을 풀어 주세요.'],
  },
  siksin: {
    name: '식신', hanja: '食神', title: '즐거움이 샘솟는 날', base: 85,
    summary: [
      '내 기운이 부드럽게 흘러나가는 날이에요. 먹고, 만들고, 즐기기 좋아요.',
      '마음에 여유가 생기는 날이에요. 좋아하는 걸 하면 운이 더 붙어요.',
      '손재주와 말솜씨가 살아나요. 작은 결과물을 하나 만들어 보세요.',
    ],
    love: ['함께 맛있는 걸 먹으면 마음이 가까워져요.', '편하게 웃는 모습이 오늘의 가장 큰 매력이에요.'],
    work: ['아이디어가 술술 나와요. 메모장을 가까이 두세요.', '꾸준히 해 온 일에서 작은 성과가 보여요.'],
    money: ['나를 위한 작은 선물은 괜찮아요. 만족도가 높아요.', '취미가 작은 수입으로 이어질 힌트가 보여요.'],
    advice: ['오늘은 좋아하는 음식 하나를 꼭 챙겨 드세요.', '재밌는 걸 먼저 하면 나머지도 술술 풀려요.'],
  },
  sanggwan: {
    name: '상관', hanja: '傷官', title: '번뜩이는 재치의 날', base: 60,
    summary: [
      '표현력이 날카로워지는 날이에요. 재치가 빛나지만 말이 칼이 될 수도 있어요.',
      '틀을 깨고 싶은 마음이 커져요. 새로운 방식을 시도하기 좋아요.',
      '감각이 예민해지는 날이에요. 창작에는 최고, 윗사람과의 대화는 조심.',
    ],
    love: ['농담이 지나치면 상처가 돼요. 칭찬을 한 스푼 더 넣어 주세요.', '나만의 매력이 돋보여요. 평소와 다른 스타일도 좋아요.'],
    work: ['기존 방식의 허점이 보여요. 지적보다 대안으로 말해 보세요.', '발표나 글쓰기처럼 나를 드러내는 일에 강해요.'],
    money: ['꾸미는 데 돈이 나가기 쉬워요. 예산을 정해 두세요.', '감으로 하는 투자는 오늘은 쉬어 가세요.'],
    advice: ['보내기 전에 메시지를 한 번 더 읽어 보세요.', '떠오른 생각은 그림이나 글로 남겨 두세요.'],
  },
  pyeonjae: {
    name: '편재', hanja: '偏財', title: '기회가 굴러오는 날', base: 75,
    summary: [
      '내가 다스릴 수 있는 기운이 크게 들어와요. 예상 못 한 기회가 생길 수 있어요.',
      '활동 반경이 넓어지는 날이에요. 새로운 장소, 새로운 사람에게 운이 있어요.',
      '통이 커지는 날이에요. 크게 벌이기 좋지만 뒷정리도 챙기세요.',
    ],
    love: ['새로운 만남의 기운이 있어요. 평소 안 가던 곳에 가 보세요.', '깜짝 이벤트가 잘 통하는 날이에요.'],
    work: ['영업, 협상, 바깥 활동에 운이 따라요.', '여러 일을 동시에 굴리는 능력이 좋아져요.'],
    money: ['뜻밖의 수입이나 할인 운이 있어요.', '들어온 만큼 나가기도 쉬워요. 바로 저축해 두세요.'],
    advice: ['오늘 들어온 제안은 일단 들어 보세요.', '평소 안 가던 길로 돌아가 보세요.'],
  },
  jeongjae: {
    name: '정재', hanja: '正財', title: '차곡차곡 쌓이는 날', base: 85,
    summary: [
      '안정적으로 거두는 기운이 들어와요. 성실하게 한 만큼 돌아와요.',
      '계획대로 흘러가는 날이에요. 미뤄 둔 정리를 하기 딱 좋아요.',
      '현실 감각이 좋아지는 날이에요. 꼼꼼함이 오늘의 무기예요.',
    ],
    love: ['진지한 대화가 관계를 한 단계 올려 줘요.', '작은 약속을 지키는 모습이 큰 신뢰가 돼요.'],
    work: ['마감과 정리에 강한 날이에요. 끝내지 못한 일을 마무리하세요.', '숫자와 문서 작업이 술술 풀려요.'],
    money: ['가계부를 정리하면 새는 돈이 보여요.', '작은 저축을 시작하기 좋은 날이에요.'],
    advice: ['할 일 목록을 만들고 하나씩 지워 보세요.', '책상 정리부터 하면 하루가 정돈돼요.'],
  },
  pyeongwan: {
    name: '편관', hanja: '偏官', title: '단단해지는 날', base: 55,
    summary: [
      '나를 누르는 기운이 세게 들어와요. 부담스럽지만 버티면 한층 단단해져요.',
      '예상 못 한 일이 생길 수 있어요. 침착하게 하나씩 처리하면 돼요.',
      '책임이 무겁게 느껴지는 날이에요. 혼자 다 지려 하지 마세요.',
    ],
    love: ['상대의 말이 날카롭게 들릴 수 있어요. 오해부터 풀어 보세요.', '든든한 사람에게 기대도 괜찮은 날이에요.'],
    work: ['압박 속에서 실력이 드러나요. 위기가 곧 기회예요.', '규칙과 절차를 꼼꼼히 지키면 탈이 없어요.'],
    money: ['갑자기 나갈 돈이 생길 수 있어요. 여유분을 확인하세요.', '벌금, 연체 같은 작은 실수를 조심하세요.'],
    advice: ['무리한 일정은 하나쯤 내려놓으세요.', '오늘은 몸 컨디션을 1순위로 챙기세요.'],
  },
  jeonggwan: {
    name: '정관', hanja: '正官', title: '인정받는 날', base: 80,
    summary: [
      '나를 바르게 이끄는 기운이 들어와요. 노력이 눈에 띄고 인정받기 좋아요.',
      '질서와 품위가 빛나는 날이에요. 약속과 예의를 지키면 운이 커져요.',
      '책임감이 칭찬으로 돌아오는 날이에요.',
    ],
    love: ['믿음직한 모습이 매력으로 보여요.', '관계를 공식적으로 정리하거나 약속하기 좋아요.'],
    work: ['윗사람의 눈에 들어요. 보고나 면접에 좋은 날이에요.', '맡은 역할을 정확히 해내면 다음 기회가 와요.'],
    money: ['정해진 수입, 계약 관련 일이 순조로워요.', '계획적인 지출은 오히려 득이 돼요.'],
    advice: ['평소보다 조금 단정하게 입어 보세요.', '먼저 인사하는 사람이 되어 보세요.'],
  },
  pyeonin: {
    name: '편인', hanja: '偏印', title: '영감이 스치는 날', base: 65,
    summary: [
      '독특한 방식으로 나를 채우는 기운이 들어와요. 직감과 영감이 예민해져요.',
      '혼자 생각할 시간이 필요한 날이에요. 조용한 곳에서 답이 떠올라요.',
      '남들과 다른 관점이 보여요. 다만 생각이 너무 많아지지 않게 하세요.',
    ],
    love: ['말보다 눈빛으로 통하는 날이에요.', '혼자만의 시간을 원한다고 솔직히 말해도 괜찮아요.'],
    work: ['연구, 기획, 공부에 몰입하기 좋아요.', '정석보다 나만의 방법이 통해요.'],
    money: ['배움에 쓰는 돈은 아깝지 않아요.', '정보는 많이 듣되, 결정은 천천히 하세요.'],
    advice: ['떠오른 직감은 메모해 두세요.', '잠들기 전 10분, 오늘을 돌아보세요.'],
  },
  jeongin: {
    name: '정인', hanja: '正印', title: '든든하게 채워지는 날', base: 85,
    summary: [
      '나를 살려 주는 기운이 따뜻하게 들어와요. 도움과 배움이 함께 오는 날이에요.',
      '마음이 편안해지는 날이에요. 누군가의 조언이 큰 힘이 돼요.',
      '배우고 받아들이기 좋은 날이에요. 새로운 공부를 시작해 보세요.',
    ],
    love: ['상대에게 보살핌을 받는 날이에요. 고맙다고 꼭 말해 주세요.', '따뜻한 말 한마디가 관계를 깊게 해요.'],
    work: ['선배나 윗사람의 도움을 받기 좋아요. 모르면 물어보세요.', '자격증, 시험, 공부 운이 좋아요.'],
    money: ['문서나 계약 관련 일이 순조로워요.', '큰돈보다 마음의 여유가 쌓이는 날이에요.'],
    advice: ['오늘은 책 한 페이지라도 읽어 보세요.', '나를 아껴 주는 사람에게 연락해 보세요.'],
  },
};

export type BranchRelation = 'hap' | 'samhap' | 'chung' | 'same' | 'none';

export const BRANCH_TEXT: Record<BranchRelation, { name: string; tag: string; delta: number; line: string }> = {
  hap: { name: '육합', tag: '#찰떡', delta: 8, line: '오늘의 땅 기운이 내 일지와 합을 이뤄요. 사람과의 인연이 부드럽게 이어져요.' },
  samhap: { name: '삼합', tag: '#한팀', delta: 5, line: '오늘의 땅 기운이 내 일지와 같은 무리예요. 팀으로 움직이면 힘이 커져요.' },
  chung: { name: '충', tag: '#변화', delta: -12, line: '오늘의 땅 기운이 내 일지와 부딪혀요. 계획이 바뀌거나 이동이 생길 수 있으니 여유를 두세요.' },
  same: { name: '같은 지지', tag: '#반복', delta: 0, line: '오늘의 땅 기운이 내 일지와 같아요. 익숙한 일이 반복되니, 해 오던 걸 다듬기 좋아요.' },
  none: { name: '보통', tag: '#잔잔', delta: 0, line: '' },
};

const ELEMENT_LUCK: Record<Element, { color: string; direction: string; numbers: [number, number]; item: string }> = {
  wood: { color: '초록', direction: '동쪽', numbers: [3, 8], item: '작은 화분' },
  fire: { color: '빨강', direction: '남쪽', numbers: [2, 7], item: '따뜻한 차' },
  earth: { color: '노랑', direction: '가운데', numbers: [5, 10], item: '도자기 컵' },
  metal: { color: '흰색', direction: '서쪽', numbers: [4, 9], item: '은색 액세서리' },
  water: { color: '남색', direction: '북쪽', numbers: [1, 6], item: '물 한 병' },
};

const ELEMENT_NATURE: Record<Element, string> = { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' };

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

export function branchRelation(a: number, b: number): BranchRelation {
  if (a === b) return 'same';
  if ((a + b) % 12 === 1) return 'hap';
  if (Math.abs(a - b) === 6) return 'chung';
  if (a % 4 === b % 4) return 'samhap';
  return 'none';
}

export interface DailyFortune {
  today: Pillar;
  god: TenGod;
  godText: TenGodText;
  branch: BranchRelation;
  score: number;
  title: string;
  summary: string;
  branchLine: string;
  fillLine: string;
  love: string;
  work: string;
  money: string;
  advice: string;
  tags: string[];
  lucky: { element: Element; color: string; direction: string; number: number; item: string };
}

export function dailyFortune(saju: SajuResult, now = new Date()): DailyFortune {
  const today = todayPillar(now);
  const dayIndex = Math.floor((now.getTime() + 9 * 3600e3) / 86400e3);
  const pick = <T,>(arr: T[], salt: number) => arr[(dayIndex + salt) % arr.length];

  const god = tenGod(saju.dayStem, today.stem);
  const g = TEN_GODS[god];
  const branch = branchRelation(saju.day.branch, today.branch);
  const b = BRANCH_TEXT[branch];

  // 내 사주에 없던 오행이 오늘 들어오나요?
  const todayEls = [stemElement(today.stem), branchElement(today.branch)];
  const missing = ELEMENTS.filter((e) => saju.elements[e] === 0);
  const filled = missing.find((e) => todayEls.includes(e));
  const fillLine = filled
    ? `내 사주에 없던 ${ELEMENT_KO[filled]}(${ELEMENT_NATURE[filled]}) 기운이 오늘 채워져요. 평소 어렵던 일이 의외로 쉽게 풀릴 수 있어요.`
    : '';

  const score = Math.max(30, Math.min(98, g.base + b.delta + (filled ? 6 : 0) + ((dayIndex * 7 + saju.dayStem) % 5) - 2));

  // 행운의 오행: 없는 오행이 있으면 그것, 없으면 나를 살려 주는 오행
  const myEl = stemElement(saju.dayStem);
  const luckEl: Element = filled ?? missing[dayIndex % Math.max(1, missing.length)] ?? ELEMENTS[(ELEMENTS.indexOf(myEl) + 4) % 5];
  const L = ELEMENT_LUCK[luckEl];

  return {
    today, god, godText: g, branch, score,
    title: g.title,
    summary: pick(g.summary, 0),
    branchLine: b.line,
    fillLine,
    love: pick(g.love, 1),
    work: pick(g.work, 0),
    money: pick(g.money, 1),
    advice: pick(g.advice, 0),
    tags: [`#${g.name}`, b.tag, ...(filled ? ['#채움'] : [])],
    lucky: { element: luckEl, color: L.color, direction: L.direction, number: L.numbers[dayIndex % 2], item: L.item },
  };
}
