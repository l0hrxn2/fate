// 방 꾸미기: 아이템 목록, 저장·불러오기, 부족한 기운 계산 (임시 버전: 모두 무료)
import { ELEMENTS, pillarName, type Element, type SajuResult } from './saju';
import { elementFavor } from './fortune';

export type DecorTab = 'floor' | 'wall' | 'furniture' | 'rug' | 'wallDeco' | 'prop';

export const TABS: { key: DecorTab; label: string }[] = [
  { key: 'floor', label: '바닥' },
  { key: 'wall', label: '벽지' },
  { key: 'furniture', label: '가구' },
  { key: 'rug', label: '러그' },
  { key: 'wallDeco', label: '벽장식' },
  { key: 'prop', label: '기운 소품' },
];

/** 가격 등급: 기본(무료) · 일반 · 특별(코인) · 보석. 가격은 wallet.ts의 PRICE 표에서 정해요 */
export type Tier = 'free' | 'normal' | 'special' | 'gem';

export interface DecorItem {
  id: string;
  name: string;
  tier: Tier;
  /** 기운 소품만: 어떤 기운을 채워 주는지 */
  element?: Element;
}

export const ITEMS: Record<DecorTab, DecorItem[]> = {
  floor: [
    { id: 'wood', tier: 'free', name: '원목' },
    { id: 'tatami', tier: 'normal', name: '다다미' },
    { id: 'checker', tier: 'normal', name: '체크 타일' },
  ],
  wall: [
    { id: 'stripe', tier: 'free', name: '크림 줄무늬' },
    { id: 'hanji', tier: 'normal', name: '한지' },
    { id: 'stars', tier: 'special', name: '별무늬' },
  ],
  furniture: [
    { id: 'bookshelf', tier: 'free', name: '책장' },
    { id: 'yakjang', tier: 'special', name: '약장' },
    { id: 'teatable', tier: 'special', name: '찻상' },
  ],
  rug: [
    { id: 'round', tier: 'free', name: '동그란 러그' },
    { id: 'taeguk', tier: 'special', name: '태극 러그' },
    { id: 'square', tier: 'normal', name: '네모 러그' },
  ],
  wallDeco: [
    { id: 'frame', tier: 'free', name: '산 액자' },
    { id: 'scroll', tier: 'special', name: '내 사주 족자' },
    { id: 'calendar', tier: 'normal', name: '달력' },
  ],
  prop: [
    { id: 'plant', tier: 'free', name: '기본 화분' },
    { id: 'bamboo', tier: 'gem', name: '대나무 화분', element: 'wood' },
    { id: 'orchid', tier: 'gem', name: '난초', element: 'wood' },
    { id: 'candle', tier: 'gem', name: '촛불', element: 'fire' },
    { id: 'lantern', tier: 'gem', name: '청사초롱', element: 'fire' },
    { id: 'pottery', tier: 'gem', name: '도자기', element: 'earth' },
    { id: 'stones', tier: 'gem', name: '돌탑', element: 'earth' },
    { id: 'bell', tier: 'gem', name: '종', element: 'metal' },
    { id: 'coins', tier: 'gem', name: '엽전 더미', element: 'metal' },
    { id: 'fishbowl', tier: 'gem', name: '어항', element: 'water' },
    { id: 'fountain', tier: 'gem', name: '분수', element: 'water' },
  ],
};

/** 기운 이름과 아이콘(쉬운 말) */
export const ELEMENT_LABEL: Record<Element, { name: string; icon: string }> = {
  wood: { name: '나무', icon: '🌳' },
  fire: { name: '불', icon: '🔥' },
  earth: { name: '흙', icon: '⛰️' },
  metal: { name: '쇠', icon: '⚔️' },
  water: { name: '물', icon: '💧' },
};

export interface DecorState {
  floor: string;
  wall: string;
  furniture: string;
  rug: string;
  wallDeco: string;
  /** 기운 소품 자리 두 곳: 창턱, 오른쪽 바닥 (비울 수 있어요) */
  sill: string | null;
  floorProp: string | null;
}

export type PropSlot = 'sill' | 'floorProp';

export const DEFAULT_DECOR: DecorState = {
  floor: 'wood', wall: 'stripe', furniture: 'bookshelf', rug: 'round', wallDeco: 'frame',
  sill: null, floorProp: 'plant',
};

const has = (tab: DecorTab, id: unknown) => typeof id === 'string' && ITEMS[tab].some((i) => i.id === id);

/** 저장된 값이 깨졌거나 없어진 아이템이면 기본값으로 바꿔요. */
export function sanitizeDecor(raw: unknown): DecorState {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pick = (tab: Exclude<DecorTab, 'prop'>) => (has(tab, r[tab]) ? (r[tab] as string) : DEFAULT_DECOR[tab]);
  const prop = (slot: PropSlot) => (r[slot] === null ? null : has('prop', r[slot]) ? (r[slot] as string) : DEFAULT_DECOR[slot]);
  return {
    floor: pick('floor'), wall: pick('wall'), furniture: pick('furniture'), rug: pick('rug'), wallDeco: pick('wallDeco'),
    sill: prop('sill'), floorProp: prop('floorProp'),
  };
}

const KEY = 'fate.decor.v1';
let memory: DecorState | null = null;

export function loadDecor(): DecorState {
  if (typeof window === 'undefined') return DEFAULT_DECOR;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? sanitizeDecor(JSON.parse(raw)) : memory ?? DEFAULT_DECOR;
  } catch {
    return memory ?? DEFAULT_DECOR;
  }
}

export function saveDecor(d: DecorState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    memory = d;
  }
}

export const propElement = (id: string | null) => ITEMS.prop.find((i) => i.id === id)?.element;

/**
 * 부족한 기운: 나에게 도움이 되는 기운(운세 계산과 같은 기준) 중
 * 내 사주에 가장 적게 들어 있는 기운 하나.
 */
export function lackingElement(saju: SajuResult): Element {
  const favor = elementFavor(saju);
  const good = ELEMENTS.filter((e) => favor[e] === 2);
  const pool = good.length ? good : ELEMENTS;
  return pool.reduce((a, b) => (saju.elements[b] < saju.elements[a] ? b : a));
}

/** 부족한 기운의 소품이 방에 놓여 있으면 충전 완료 */
export const isCharged = (d: DecorState, el: Element) => propElement(d.sill) === el || propElement(d.floorProp) === el;

/** 받침에 따라 '이나/나', '으로/로'를 붙여요 (ㄹ 받침은 '로'). */
function batchim(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 ? code % 28 : 0;
}
const ina = (w: string) => w + (batchim(w) ? '이나' : '나');
const euro = (w: string) => { const b = batchim(w); return w + (b && b !== 8 ? '으로' : '로'); };

/** 예: "당신은 💧물 기운이 부족해요. 어항이나 분수로 기운을 충전해 보세요!" */
export function chargeHint(el: Element) {
  const [a, b] = ITEMS.prop.filter((i) => i.element === el).map((i) => i.name);
  const { name, icon } = ELEMENT_LABEL[el];
  return `당신은 ${icon}${name} 기운이 부족해요. ${ina(a)} ${euro(b)} 기운을 충전해 보세요!`;
}

/** 사주 족자에 쓸 네 기둥: 왼쪽부터 시·일·월·년 (시간을 모르면 빈칸) */
export const sajuScroll = (saju: SajuResult) =>
  [saju.hour ? pillarName(saju.hour) : '　　', pillarName(saju.day), pillarName(saju.month), pillarName(saju.year)];
