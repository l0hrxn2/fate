// 코인·보석, 산 아이템, 출석·운세 보상 (임시 버전: 이 기기에 저장)
import type { DecorItem } from './decor';

/* ───────── 숫자는 여기서만 바꾸면 돼요 ───────── */

/** 보상 */
export const REWARD = {
  /** 처음 시작 선물 (코인) */
  start: 100,
  /** 출석, 하루 1번 (코인) */
  checkIn: 5,
  /** 오늘의 운세 펼쳐 보기, 하루 1번 (코인) */
  fortune: 5,
  /** 연속 출석 며칠마다 보석을 줄지 */
  streakDays: 7,
  /** 연속 출석 보상 (보석) */
  streakGems: 9,
};

/** 아이템 가격: 일반·특별은 코인, 기운 소품은 보석 */
export const PRICE = { normal: 90, special: 150, gem: 20 };

/** 충전 꾸러미 (결제는 아직 준비 중). amount + bonus 만큼 받아요. popular는 '인기' 표시 */
export interface Pack { amount: number; bonus: number; won: number; popular?: boolean }

export const COIN_PACKS: Pack[] = [
  { amount: 100, bonus: 0, won: 990 },
  { amount: 300, bonus: 30, won: 2900, popular: true },
  { amount: 1000, bonus: 200, won: 9900 },
];

export const GEM_PACKS: Pack[] = [
  { amount: 10, bonus: 0, won: 990 },
  { amount: 30, bonus: 3, won: 2900, popular: true },
  { amount: 100, bonus: 20, won: 9900 },
];

/** 2027 신년운세 잠금 가격 (보석) */
export const NY_PRICE = { overall: 50, field: 30, monthly: 50 };

/** 처음 시작할 때 주는 쿠폰: 분야별 2장, 전체 흐름 1장 */
export const START_COUPONS: CouponKind[] = ['field', 'field', 'overall'];

/* ───────── */

/** 쿠폰 종류: field = 분야별 운세 하나, overall = 올해 전체 흐름 */
export type CouponKind = 'field' | 'overall';
export interface Coupon {
  id: string;
  kind: CouponKind;
  /** 쓴 곳 (잠금 이름). 안 썼으면 null */
  usedFor: string | null;
}

/** 신년운세에서 잠긴 것들의 이름 */
export type NyKey = 'ny2027.overall' | 'ny2027.monthly' | `ny2027.field.${string}`;
export const nyFieldKey = (field: string): NyKey => `ny2027.field.${field}`;
/** 이 잠금에 쓸 수 있는 쿠폰 종류 (월별 상세는 쿠폰 없음) */
export const couponKindFor = (key: NyKey): CouponKind | null =>
  key === 'ny2027.overall' ? 'overall' : key.startsWith('ny2027.field.') ? 'field' : null;
export const nyPrice = (key: NyKey) =>
  key === 'ny2027.overall' ? NY_PRICE.overall : key === 'ny2027.monthly' ? NY_PRICE.monthly : NY_PRICE.field;

const startCoupons = (): Coupon[] => START_COUPONS.map((kind, i) => ({ id: `start-${i + 1}`, kind, usedFor: null }));

export type Currency = 'coin' | 'gem';
export const CURRENCY_ICON: Record<Currency, string> = { coin: '🪙', gem: '💎' };

export interface Wallet {
  coins: number;
  gems: number;
  /** 산 아이템 id (기본 아이템은 따로 적지 않아도 가진 걸로 봐요) */
  owned: string[];
  /** 마지막 출석한 날(한국 날짜, YYYY-MM-DD) */
  lastCheckIn: string | null;
  /** 연속 출석 날 수 (1~7) */
  streak: number;
  /** 운세 보상을 받은 날 */
  fortuneDay: string | null;
  /** 가진 쿠폰 (쓴 것도 남겨 둬요) */
  coupons: Coupon[];
  /** 연 신년운세 항목 */
  unlocked: string[];
}

/** 한국 날짜 YYYY-MM-DD */
export const kstDay = (now: Date | number) => new Date(+now + 9 * 3600e3).toISOString().slice(0, 10);

/** 새 지갑. 이미 방에 놓여 있던 아이템은 가진 걸로 쳐요(무료 시험판에서 놓은 것). */
export function newWallet(placed: string[] = []): Wallet {
  return {
    coins: REWARD.start, gems: 0, owned: [...new Set(placed)], lastCheckIn: null, streak: 0, fortuneDay: null,
    coupons: startCoupons(), unlocked: [],
  };
}

export function price(item: DecorItem): { currency: Currency; amount: number } | null {
  if (item.tier === 'free') return null;
  if (item.tier === 'gem') return { currency: 'gem', amount: PRICE.gem };
  return { currency: 'coin', amount: PRICE[item.tier] };
}

export const isOwned = (w: Wallet, item: DecorItem) => item.tier === 'free' || w.owned.includes(item.id);

/** 출석: 그날 처음이면 코인, 7일 연속이면 보석도 줘요 */
export function checkIn(w: Wallet, now: Date | number = Date.now()) {
  const today = kstDay(now);
  if (w.lastCheckIn === today) return { wallet: w, coins: 0, gems: 0 };
  const yesterday = kstDay(+now - 86400e3);
  const streak = (w.lastCheckIn === yesterday ? w.streak % REWARD.streakDays : 0) + 1;
  const gems = streak === REWARD.streakDays ? REWARD.streakGems : 0;
  return {
    wallet: { ...w, coins: w.coins + REWARD.checkIn, gems: w.gems + gems, lastCheckIn: today, streak },
    coins: REWARD.checkIn,
    gems,
  };
}

/** 오늘의 운세 보상: 하루 1번 */
export function claimFortune(w: Wallet, now: Date | number = Date.now()) {
  const today = kstDay(now);
  if (w.fortuneDay === today) return { wallet: w, coins: 0 };
  return { wallet: { ...w, coins: w.coins + REWARD.fortune, fortuneDay: today }, coins: REWARD.fortune };
}

export type BuyResult =
  | { ok: true; wallet: Wallet }
  | { ok: false; currency: Currency; short: number };

export function buy(w: Wallet, item: DecorItem): BuyResult {
  const p = price(item);
  if (!p || isOwned(w, item)) return { ok: true, wallet: w };
  const have = p.currency === 'coin' ? w.coins : w.gems;
  if (have < p.amount) return { ok: false, currency: p.currency, short: p.amount - have };
  const left = have - p.amount;
  return {
    ok: true,
    wallet: { ...w, ...(p.currency === 'coin' ? { coins: left } : { gems: left }), owned: [...w.owned, item.id] },
  };
}

/* ───────── 신년운세 잠금 ───────── */

export const isUnlocked = (w: Wallet, key: NyKey) => w.unlocked.includes(key);
/** 이 잠금에 쓸 수 있는 남은 쿠폰 */
export function freeCoupon(w: Wallet, key: NyKey): Coupon | null {
  const kind = couponKindFor(key);
  return (kind && w.coupons.find((c) => c.kind === kind && !c.usedFor)) || null;
}

/** 보석으로 열기 */
export function unlockWithGems(w: Wallet, key: NyKey): BuyResult {
  if (isUnlocked(w, key)) return { ok: true, wallet: w };
  const cost = nyPrice(key);
  if (w.gems < cost) return { ok: false, currency: 'gem', short: cost - w.gems };
  return { ok: true, wallet: { ...w, gems: w.gems - cost, unlocked: [...w.unlocked, key] } };
}

/** 쿠폰으로 열기. 쓸 쿠폰이 없으면 null */
export function unlockWithCoupon(w: Wallet, key: NyKey): Wallet | null {
  if (isUnlocked(w, key)) return w;
  const c = freeCoupon(w, key);
  if (!c) return null;
  return {
    ...w,
    coupons: w.coupons.map((x) => (x.id === c.id ? { ...x, usedFor: key } : x)),
    unlocked: [...w.unlocked, key],
  };
}

/* ───────── 저장 ───────── */

const KEY = 'fate.wallet.v1';
let memory: Wallet | null = null;

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : d);
const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

export function sanitizeWallet(raw: unknown): Wallet | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  return {
    coins: num(r.coins, 0),
    gems: num(r.gems, 0),
    owned: Array.isArray(r.owned) ? r.owned.filter((x): x is string => typeof x === 'string') : [],
    lastCheckIn: day(r.lastCheckIn),
    streak: Math.min(num(r.streak, 0), REWARD.streakDays),
    fortuneDay: day(r.fortuneDay),
    // 쿠폰이 생기기 전에 시작한 사람도 처음 선물을 받아요
    coupons: Array.isArray(r.coupons)
      ? r.coupons.flatMap((c): Coupon[] => {
          if (!c || typeof c !== 'object') return [];
          const x = c as Record<string, unknown>;
          if (typeof x.id !== 'string' || (x.kind !== 'field' && x.kind !== 'overall')) return [];
          return [{ id: x.id, kind: x.kind, usedFor: typeof x.usedFor === 'string' ? x.usedFor : null }];
        })
      : startCoupons(),
    unlocked: Array.isArray(r.unlocked) ? r.unlocked.filter((x): x is string => typeof x === 'string') : [],
  };
}

/** 저장된 지갑. 처음이면 null */
export function loadWallet(): Wallet | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? sanitizeWallet(JSON.parse(raw)) : memory;
  } catch {
    return memory;
  }
}

export function saveWallet(w: Wallet) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(w));
  } catch {
    memory = w;
  }
}
