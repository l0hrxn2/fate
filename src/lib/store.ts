// 지갑·방을 어디에 저장할지 정해요: 로그인 중이면 서버, 아니면 이 기기.
// 화면은 이 파일의 함수만 부르면 돼요. 서버에서는 숫자 검사도 서버가 해요.
import { api, db, type ServerWallet, type ServerWalletFull } from './api';
import { DEFAULT_DECOR, loadDecor, sanitizeDecor, saveDecor, type DecorItem, type DecorState } from './decor';
import {
  buy, checkIn, claimFortune, loadWallet, newWallet, saveWallet, unlockWithCoupon, unlockWithGems,
  type BuyResult, type NyKey, type Wallet,
} from './wallet';

export interface State {
  wallet: Wallet;
  decor: DecorState;
  /** true: 서버에 저장 (로그인 중) */
  server: boolean;
  /** 이 기기에서 처음 시작했어요 (시작 선물 안내용) */
  first: boolean;
  /** 친구에게 생년월일 공개 (서버일 때만) */
  birthPublic: boolean;
}

/** 로그인 중인지 */
export async function loggedIn(): Promise<boolean> {
  const c = db();
  if (!c) return false;
  const { data } = await c.auth.getSession();
  return !!data.session;
}

/** 서버 지갑 → 화면에서 쓰는 모양 */
export function fromServer(w: ServerWalletFull): Wallet {
  return {
    ...merge(newWallet(), w),
    owned: w.owned,
    coupons: w.coupons.map((c) => ({ id: c.id, kind: c.kind, usedFor: c.used_for })),
    unlocked: w.unlocked,
  };
}

/** 코인·보석·출석만 바뀌었을 때 */
function merge(w: Wallet, s: ServerWallet): Wallet {
  return { ...w, coins: s.coins, gems: s.gems, streak: s.streak, lastCheckIn: s.last_check_in, fortuneDay: s.fortune_day };
}

/** 지갑과 방 불러오기 */
export async function loadState(): Promise<State> {
  if (await loggedIn()) {
    const me = await api.me();
    if (me) return { wallet: fromServer(me.wallet), decor: sanitizeDecor(me.room ?? DEFAULT_DECOR), server: true, first: false, birthPublic: me.birth.is_public };
  }
  const decor = loadDecor();
  const saved = loadWallet();
  // 무료 시험판에서 이미 놓은 아이템은 가진 걸로
  const wallet = saved ?? newWallet([decor.floor, decor.wall, decor.furniture, decor.rug, decor.wallDeco, decor.sill, decor.floorProp].filter((x): x is string => !!x));
  if (!saved) saveWallet(wallet);
  return { wallet, decor, server: false, first: !saved, birthPublic: false };
}

/** 출석 */
export async function doCheckIn(s: State): Promise<{ wallet: Wallet; coins: number; gems: number }> {
  if (s.server) {
    const r = await api.checkIn();
    return { wallet: merge(s.wallet, r.wallet), coins: r.coins, gems: r.gems };
  }
  const r = checkIn(s.wallet);
  saveWallet(r.wallet);
  return r;
}

/** 오늘의 운세 보상 */
export async function doClaimFortune(w: Wallet, server: boolean): Promise<{ wallet: Wallet; coins: number }> {
  if (server) {
    const r = await api.claimFortune();
    return { wallet: merge(w, r.wallet), coins: r.coins };
  }
  const r = claimFortune(w);
  saveWallet(r.wallet);
  return r;
}

/** 아이템 사기 */
export async function doBuy(w: Wallet, item: DecorItem, server: boolean): Promise<BuyResult> {
  if (server) {
    const r = await api.buyItem(item.id);
    if (!r.ok) return r;
    return { ok: true, wallet: { ...merge(w, r.wallet), owned: w.owned.includes(item.id) ? w.owned : [...w.owned, item.id] } };
  }
  const r = buy(w, item);
  if (r.ok) saveWallet(r.wallet);
  return r;
}

/** 방 저장 */
export async function doSaveDecor(d: DecorState, server: boolean): Promise<void> {
  if (server) await api.saveRoom(d);
  else saveDecor(d);
}

/** 신년운세 보석으로 열기 */
export async function doUnlockGems(w: Wallet, key: NyKey, server: boolean): Promise<BuyResult> {
  if (server) {
    const r = await api.unlockWithGems(key);
    return r.ok ? { ok: true, wallet: fromServer(r.wallet) } : { ok: false, currency: 'gem', short: r.short ?? 0 };
  }
  const r = unlockWithGems(w, key);
  if (r.ok) saveWallet(r.wallet);
  return r;
}

/** 신년운세 쿠폰으로 열기. 쓸 쿠폰이 없으면 null */
export async function doUnlockCoupon(w: Wallet, key: NyKey, server: boolean): Promise<Wallet | null> {
  if (server) {
    const r = await api.unlockWithCoupon(key);
    return r.ok ? fromServer(r.wallet) : null;
  }
  const r = unlockWithCoupon(w, key);
  if (r) saveWallet(r);
  return r;
}

/** 서버에 연결하지 못했을 때 보여 줄 말 */
export const SERVER_ERROR = '서버에 연결하지 못했어요. 잠시 후 다시 해 주세요';
