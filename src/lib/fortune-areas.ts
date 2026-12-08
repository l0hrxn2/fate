// 분야별 운세: 연애 · 일 · 공부 · 재물
// 분야마다 사주에서 실제로 보는 십성이 달라요.
//   연애: 남자는 재성(정재·편재), 여자는 관성(정관·편관)이 연인의 기운이에요. 도화, 일지(배우자 자리)의 합·충도 봐요.
//   일:   관성(직장·평가)이 중심, 식상(성과)과 재성(보상)이 거들어요. 월지(사회 자리)의 합·충, 역마도 봐요.
//   공부: 인성(배움·시험)이 중심, 식신(표현·발표)이 거들고, 재성은 인성을 누르니 방해가 돼요.
//   재물: 재성(돈)이 중심, 식상(돈을 만드는 힘)이 거들고, 겁재·비견은 돈을 나눠 가져가요.
import { josa } from './josa';
import { branchElement, stemElement, type Element } from './saju';
import type { SajuResult } from './saju';
import { THEMES, elementFavor, strongestEvent, tenGod, todaySinsal, type DailyFortune, type TenGod } from './fortune';

export type AreaKey = 'love' | 'work' | 'study' | 'money';
type Group = 'bigeop' | 'siksang' | 'jaeseong' | 'gwanseong' | 'inseong';

const GROUP_OF: Record<TenGod, Group> = {
  bigyeon: 'bigeop', geopjae: 'bigeop', siksin: 'siksang', sanggwan: 'siksang',
  pyeonjae: 'jaeseong', jeongjae: 'jaeseong', pyeongwan: 'gwanseong', jeonggwan: 'gwanseong',
  pyeonin: 'inseong', jeongin: 'inseong',
};

/** 지지 속 대표 천간(본기): 子癸 丑己 寅甲 卯乙 辰戊 巳丙 午丁 未己 申庚 酉辛 戌戊 亥壬 */
const MAIN_STEM = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];

/** 지지의 십성은 본기로 봐요. */
export function branchGod(myStem: number, branch: number): TenGod {
  return tenGod(myStem, MAIN_STEM[branch]);
}

/* ───────── 문장 ───────── */

type Band = 'good' | 'mid' | 'bad';
const bandOf = (stars: number): Band => (stars >= 4 ? 'good' : stars === 3 ? 'mid' : 'bad');

interface AreaText {
  label: string;
  icon: string;
  /** 이 분야에서 중심이 되는 기운의 이름 */
  mainName: (gender: 'm' | 'f') => string;
  headline: Record<Band, [string, string]>;
  situations: [string, string];
  situation: Record<Band, [[string, string], [string, string]]>;
  tip: Record<Band, [string, string]>;
}

const AREA_TEXT: Record<AreaKey, AreaText> = {
  love: {
    label: '연애', icon: '💗',
    mainName: (g) => (g === 'm' ? '재성(연인의 기운)' : '관성(연인의 기운)'),
    headline: {
      good: ['마음이 통하는 신호가 많은 날이에요.', '설렘과 따뜻함이 함께 찾아오는 날이에요.'],
      mid: ['큰 변화는 없지만 잔잔하게 이어지는 날이에요.', '평소처럼 대하면 무난한 날이에요.'],
      bad: ['작은 말에도 마음이 흔들리기 쉬운 날이에요.', '오해가 생기기 쉬우니 천천히 가는 게 좋은 날이에요.'],
    },
    situations: ['솔로라면', '연인이 있다면'],
    situation: {
      good: [
        ['새로운 사람을 만날 기회가 있어요. 초대나 모임은 일단 가 보세요.', '눈여겨보던 사람에게 먼저 말을 걸어 보세요. 반응이 좋아요.'],
        ['함께 새로운 곳에 가 보세요. 추억이 하나 더 쌓여요.', '평소 못 했던 고마운 말을 전하기 좋은 날이에요.'],
      ],
      mid: [
        ['급하게 다가가기보다 가볍게 안부를 묻는 정도가 좋아요.', '나를 가꾸는 시간이 다음 만남의 매력이 돼요.'],
        ['특별한 이벤트보다 일상의 대화가 관계를 지켜 줘요.', '서로의 하루를 묻는 것만으로 충분한 날이에요.'],
      ],
      bad: [
        ['오늘은 고백이나 큰 결정보다 관찰이 나아요.', '외로움에 서두르면 후회할 수 있어요. 친구와 시간을 보내세요.'],
        ['서운한 일이 있어도 오늘은 하루 묵혀 두고 말하세요.', '연락이 뜸해도 의미를 크게 두지 마세요. 상대도 바쁜 날일 수 있어요.'],
      ],
    },
    tip: {
      good: ['오늘은 밝은 색 옷이 매력을 살려 줘요.', '상대 이야기에 "그래서?"라고 한 번 더 물어 주세요.'],
      mid: ['짧은 메시지 하나가 관계를 따뜻하게 해요.', '좋아하는 노래를 공유해 보세요.'],
      bad: ['감정이 올라오면 답장 전에 10분만 기다려 보세요.', '오늘은 나를 먼저 챙기는 날로 정해 보세요.'],
    },
  },
  work: {
    label: '일', icon: '💼',
    mainName: () => '관성(직장·평가의 기운)',
    headline: {
      good: ['일이 술술 풀리고 노력이 눈에 띄는 날이에요.', '맡은 일에서 존재감이 드러나는 날이에요.'],
      mid: ['정해진 일을 차근차근 하면 되는 날이에요.', '큰 성과보다 꾸준함이 쌓이는 날이에요.'],
      bad: ['예상 못 한 변수가 생기기 쉬운 날이에요.', '압박이 느껴지지만 침착하면 넘길 수 있는 날이에요.'],
    },
    situations: ['업무', '함께 일하는 사람'],
    situation: {
      good: [
        ['어려운 과제를 맡아도 좋아요. 해내면 평가가 올라가요.', '보고, 제안, 발표처럼 나를 보여 주는 일에 강해요.'],
        ['윗사람이 내 노력을 알아봐 줘요.', '동료와 손발이 잘 맞아요. 함께하면 속도가 빨라져요.'],
      ],
      mid: [
        ['밀린 일을 정리하고 우선순위를 다시 세워 보세요.', '새 일을 벌이기보다 하던 일을 마무리하세요.'],
        ['무난한 관계 속에서 내 역할에 집중하면 돼요.', '필요한 말만 정확하게 하면 오해가 없어요.'],
      ],
      bad: [
        ['일정이 바뀌거나 일이 몰릴 수 있어요. 여유 시간을 남겨 두세요.', '실수가 나기 쉬워요. 보내기 전에 한 번 더 확인하세요.'],
        ['윗사람의 지적이 날카롭게 들릴 수 있어요. 감정보다 내용을 보세요.', '동료와 의견이 부딪혀도 오늘은 한발 물러서세요.'],
      ],
    },
    tip: {
      good: ['오늘 떠오른 아이디어는 바로 말로 꺼내 보세요.', '어려운 일부터 오전에 처리해 보세요.'],
      mid: ['할 일을 세 개만 골라 끝내 보세요.', '책상 정리로 하루를 시작해 보세요.'],
      bad: ['중요한 결정은 내일로 미뤄도 괜찮아요.', '점심시간엔 일 생각을 잠시 내려놓으세요.'],
    },
  },
  study: {
    label: '공부', icon: '📚',
    mainName: () => '인성(배움·시험의 기운)',
    headline: {
      good: ['머리에 쏙쏙 들어오는 날이에요.', '배움의 기운이 채워지는 날이에요.'],
      mid: ['평소만큼 집중할 수 있는 날이에요.', '복습하며 다지기 좋은 날이에요.'],
      bad: ['집중이 흩어지기 쉬운 날이에요.', '마음이 바깥으로 향해 책상 앞이 답답한 날이에요.'],
    },
    situations: ['집중·암기', '시험·발표'],
    situation: {
      good: [
        ['어려운 단원에 도전해 보세요. 이해가 빨라요.', '새로운 공부나 강의를 시작하기 좋아요.'],
        ['시험이나 면접이 있다면 실력이 그대로 나와요.', '발표에서 내 생각을 또렷하게 전할 수 있어요.'],
      ],
      mid: [
        ['새 진도보다 틀린 문제를 다시 보는 게 효과적이에요.', '정해 둔 분량만 지켜도 충분해요.'],
        ['아는 문제부터 풀면 흐름을 탈 수 있어요.', '준비한 만큼 나오는 날이에요. 마지막 정리를 해 두세요.'],
      ],
      bad: [
        ['한 시간 내내보다 25분 집중, 5분 휴식이 나아요.', '휴대폰을 다른 방에 두면 집중이 돌아와요.'],
        ['실수하기 쉬워요. 문제를 끝까지 읽고 답하세요.', '긴장이 커질 수 있어요. 시작 전 크게 숨 세 번 쉬세요.'],
      ],
    },
    tip: {
      good: ['오늘 배운 걸 누군가에게 설명해 보세요. 오래 기억돼요.', '평소보다 30분 더 해도 지치지 않아요.'],
      mid: ['공부 장소를 한 번 바꿔 보세요.', '오늘 할 분량을 종이에 적고 시작하세요.'],
      bad: ['오늘은 가벼운 복습만 하고 일찍 자는 것도 공부예요.', '좋아하는 과목부터 시작해 시동을 거세요.'],
    },
  },
  money: {
    label: '재물', icon: '💰',
    mainName: () => '재성(돈의 기운)',
    headline: {
      good: ['돈이 들어오는 길이 열리는 날이에요.', '작은 이득이 쌓이는 날이에요.'],
      mid: ['들어오고 나가는 돈이 비슷한 날이에요.', '평소 씀씀이를 지키면 무난한 날이에요.'],
      bad: ['돈이 새기 쉬운 날이에요.', '지갑을 단단히 닫아야 하는 날이에요.'],
    },
    situations: ['들어오는 돈', '나가는 돈'],
    situation: {
      good: [
        ['용돈, 보너스, 할인처럼 반가운 돈 소식이 있어요.', '하던 일의 대가가 생각보다 크게 돌아와요.'],
        ['필요한 물건을 사기에 좋은 날이에요. 좋은 조건을 만나요.', '나를 위한 투자는 아깝지 않아요.'],
      ],
      mid: [
        ['큰돈보다 꾸준한 수입이 흐르는 날이에요.', '정해진 돈이 정해진 날에 들어와요.'],
        ['꼭 필요한 것만 사면 남는 돈이 생겨요.', '자잘한 구독료를 한 번 점검해 보세요.'],
      ],
      bad: [
        ['기대했던 돈이 늦어질 수 있어요. 미리 계획에 넣지 마세요.', '쉽게 버는 돈 이야기는 오늘은 듣기만 하세요.'],
        ['충동구매, 빌려주기, 보증은 오늘은 피하세요.', '친구 따라 쓰는 돈이 커질 수 있어요.'],
      ],
    },
    tip: {
      good: ['남는 돈의 일부는 바로 저축 통장으로 옮기세요.', '가계부에 오늘의 수입을 기록해 보세요.'],
      mid: ['장바구니에 담고 하루 뒤에 결제해 보세요.', '오늘 쓴 돈을 자기 전에 한 번 돌아보세요.'],
      bad: ['카드 대신 정해 둔 금액만 쓰는 날로 정해 보세요.', '오늘은 지갑을 열기 전에 "꼭 필요한가?"를 물어보세요.'],
    },
  },
};

/** 분야별 오늘의 주제 문장(오늘의 십성 × 좋음/나쁨) */
const STUDY_THEME: Record<TenGod, { good: string; bad: string }> = {
  bigyeon: { good: '스터디나 친구와 함께하면 서로 끌어 줘요.', bad: '친구와 비교하면 의욕이 꺾여요. 내 진도만 보세요.' },
  geopjae: { good: '경쟁심이 집중력으로 바뀌어요. 목표 점수를 정해 보세요.', bad: '남의 속도에 휩쓸리기 쉬워요. 계획을 지키세요.' },
  siksin: { good: '말하고 써 보며 익히는 공부가 잘 맞아요.', bad: '놀고 싶은 마음이 커요. 공부 뒤 보상을 정해 두세요.' },
  sanggwan: { good: '창의적인 과제, 글쓰기, 발표에 강해요.', bad: '외우는 공부가 지루하게 느껴져요. 방식을 바꿔 보세요.' },
  pyeonjae: { good: '여러 과목을 넓게 훑기 좋아요.', bad: '딴생각과 약속이 공부 시간을 빼앗아요.' },
  jeongjae: { good: '계획표대로 착착 진행돼요.', bad: '자잘한 일에 시간을 뺏기기 쉬워요.' },
  pyeongwan: { good: '어려운 문제에 도전할 힘이 생겨요.', bad: '시험 압박이 크게 느껴져요. 쉬운 것부터 하세요.' },
  jeonggwan: { good: '규칙적인 공부 습관이 빛을 봐요.', bad: '평가가 신경 쓰여 긴장하기 쉬워요.' },
  pyeonin: { good: '깊이 파고드는 공부, 연구에 몰입하기 좋아요.', bad: '생각이 많아 진도가 안 나갈 수 있어요.' },
  jeongin: { good: '선생님이나 선배의 도움이 크게 와닿아요. 질문하세요.', bad: '준비만 하다 시간이 가요. 바로 시작하세요.' },
};

/* ───────── 계산 ───────── */

interface AreaRule {
  main: Group[] | ((g: 'm' | 'f') => Group[]);
  sub: Group[];
  minus: TenGod[];
}

const RULES: Record<AreaKey, AreaRule> = {
  love: { main: (g) => (g === 'm' ? ['jaeseong'] : ['gwanseong']), sub: ['siksang'], minus: ['geopjae'] },
  work: { main: ['gwanseong'], sub: ['siksang', 'jaeseong'], minus: ['sanggwan'] },
  study: { main: ['inseong'], sub: ['siksang'], minus: ['pyeonjae', 'jeongjae'] },
  money: { main: ['jaeseong'], sub: ['siksang'], minus: ['geopjae', 'bigyeon'] },
};

const GROUP_KO: Record<Group, string> = { bigeop: '비겁', siksang: '식상', jaeseong: '재성', gwanseong: '관성', inseong: '인성' };
const GOD_KO: Record<TenGod, string> = {
  bigyeon: '비견', geopjae: '겁재', siksin: '식신', sanggwan: '상관', pyeonjae: '편재',
  jeongjae: '정재', pyeongwan: '편관', jeonggwan: '정관', pyeonin: '편인', jeongin: '정인',
};

export interface AreaReading {
  key: AreaKey;
  label: string;
  icon: string;
  stars: number;
  headline: string;
  reason: string;
  theme: string;
  extra: string;
  situations: { label: string; text: string }[];
  tip: string;
}

function hash(...xs: number[]) {
  let h = 2166136261;
  for (const x of xs) { h ^= x + 0x9e3779b9; h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return h >>> 0;
}

export function areaReadings(saju: SajuResult, gender: 'm' | 'f', f: DailyFortune, now = new Date()): AreaReading[] {
  const favor = elementFavor(saju);
  const dayIndex = Math.floor((now.getTime() + 9 * 3600e3) / 86400e3);
  const seed = saju.dayStem * 12 + saju.day.branch;
  const arrivals: { god: TenGod; el: Element; w: number; where: string }[] = [
    { god: tenGod(saju.dayStem, f.today.stem), el: stemElement(f.today.stem), w: 1, where: '하늘' },
    { god: branchGod(saju.dayStem, f.today.branch), el: branchElement(f.today.branch), w: 0.8, where: '땅' },
  ];
  const { event, pillar } = strongestEvent(saju, f.today.branch);
  const sinsal = todaySinsal(saju, f.today.branch);
  const overall = [2, 1, 0, -1, -2][f.grade];

  return (['love', 'work', 'study', 'money'] as AreaKey[]).map((key, ai) => {
    const rule = RULES[key];
    const main = typeof rule.main === 'function' ? rule.main(gender) : rule.main;
    const T = AREA_TEXT[key];
    let raw = overall * 0.5;
    const reasons: string[] = [];
    const extras: string[] = [];
    const subs: Partial<Record<Group, string[]>> = {};

    for (const a of arrivals) {
      const g = GROUP_OF[a.god];
      const fv = favor[a.el];
      if (main.includes(g)) {
        raw += (fv > 0 ? 1.6 : fv < 0 ? -0.4 : 0.9) * a.w;
        reasons.unshift(`오늘 ${a.where}의 기운으로 ${T.mainName(gender)}인 ${josa(GOD_KO[a.god], '이', '가')} 들어왔어요. ${fv > 0 ? '나에게 맞는 기운이라 반가운 흐름이에요.' : fv < 0 ? '다만 나에게는 부담이 되는 기운이라, 기회와 압박이 함께 와요.' : '좋지도 나쁘지도 않게 무난히 흘러요.'}`);
      } else if (rule.sub.includes(g)) {
        raw += (fv > 0 ? 0.8 : fv < 0 ? -0.3 : 0.4) * a.w;
        (subs[g] ??= []).push(GOD_KO[a.god]);
      }
      if (rule.minus.includes(a.god)) {
        raw -= 0.9 * a.w;
        reasons.push(`${GOD_KO[a.god]} 기운이 ${key === 'study' ? '집중을 흩트려요' : key === 'love' ? '경쟁자나 방해꾼을 부를 수 있어요' : key === 'work' ? '규칙과 부딪히게 만들 수 있어요' : '돈을 나눠 가져가려 해요'}.`);
      }
    }

    for (const [g, names] of Object.entries(subs) as [Group, string[]][]) {
      reasons.push(`${GROUP_KO[g]}(${[...new Set(names)].join('·')}) 기운이 ${josa(T.label, '을', '를')} 거들어요.`);
    }

    // 분야별 특별한 신호
    if (key === 'love') {
      if (sinsal === 'dohwa') { raw += 1; extras.push('도화의 날이라 인기와 매력이 올라가요.'); }
      if (pillar === 'day' && event === 'hap') { raw += 1; extras.push('배우자 자리(일지)와 합을 이뤄 관계가 가까워져요.'); }
      if (pillar === 'day' && event === 'chung') { raw -= 1.5; extras.push('배우자 자리(일지)가 흔들려 다툼이나 거리감이 생기기 쉬워요.'); }
      if (pillar === 'day' && event === 'hyeong') { raw -= 0.5; extras.push('배우자 자리(일지)를 건드려 작은 서운함이 생길 수 있어요.'); }
    }
    if (key === 'work') {
      if (sinsal === 'yeokma') { raw += 0.3; extras.push('역마의 날이라 외근, 출장, 이동이 일을 풀어 줘요.'); }
      if (pillar === 'month' && event === 'hap') { raw += 1; extras.push('사회 자리(월지)와 합을 이뤄 협력과 제안이 잘 들어와요.'); }
      if (pillar === 'month' && event === 'chung') { raw -= 1.2; extras.push('사회 자리(월지)가 흔들려 일정 변경이나 자리 이동이 생길 수 있어요.'); }
      if (sinsal === 'gwiin') { raw += 0.5; extras.push('귀인의 날이라 막힌 일을 도와줄 사람이 나타나요.'); }
    }
    if (key === 'study') {
      if (sinsal === 'gwiin') { raw += 0.8; extras.push('귀인의 날이라 좋은 선생님이나 자료를 만나요.'); }
      if (sinsal === 'yeokma') { raw -= 0.3; extras.push('역마의 날이라 엉덩이가 들썩여요. 장소를 바꿔 공부하면 나아요.'); }
    }
    if (key === 'money') {
      if (sinsal === 'gwiin') { raw += 0.5; extras.push('귀인의 날이라 돈 문제를 도와줄 사람이 있어요.'); }
      if (event === 'chung') { raw -= 0.5; extras.push('변동의 기운이 있어 예상 밖 지출이 생길 수 있어요.'); }
    }

    if (reasons.length === 0) reasons.push(`오늘은 ${T.mainName(gender)}이 직접 들어오지 않아요. 하루 전체 흐름을 따라가요.`);

    const stars = Math.max(1, Math.min(5, Math.round(3 + raw * 0.75)));
    const band = bandOf(stars);
    const side = band === 'bad' ? 'bad' : 'good';
    const p = <T,>(arr: readonly T[], salt: number) => arr[hash(dayIndex, seed, ai * 10 + salt) % arr.length];
    const theme = key === 'study' ? STUDY_THEME[f.god][side] : THEMES[f.god][key][side];

    return {
      key, label: T.label, icon: T.icon, stars,
      headline: p(T.headline[band], 1),
      reason: [...new Set(reasons)].join(' '),
      theme,
      extra: extras.join(' '),
      situations: T.situations.map((label, i) => ({ label, text: p(T.situation[band][i], 2 + i) })),
      tip: p(T.tip[band], 5),
    };
  });
}
