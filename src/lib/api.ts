// 서버(Supabase)와 주고받는 일은 모두 이 파일에서 해요.
// 로그인하면 내 정보·코인·방·쿠폰은 모두 서버에 저장돼요 (로그인 안 하면 기기에만).
// 코인·보석·아이템·친구는 서버 기능(rpc)으로만 바뀌고, 숫자 검사도 서버가 해요.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DecorState } from './decor';
import { computeSaju, type BirthInput, type Element } from './saju';
import type { CouponKind, Currency } from './wallet';
import type { CompatResponse } from '@/app/api/compat/route';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let client: SupabaseClient | null = null;

/** 서버 주소가 설정돼 있을 때만 연결해요 (미리보기 등에서는 없음) */
export function db(): SupabaseClient | null {
  if (!URL || !KEY) return null;
  // pkce: 로그인 후 돌아온 주소의 ?code= 를 자동으로 로그인 정보로 바꿔요
  client ??= createClient(URL, KEY, { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true } });
  return client;
}

/* ───────── 서버에서 오는 모양 ───────── */

export interface ServerProfile {
  id: string;
  name: string;
  gender: 'm' | 'f';
  day_stem: number;
  day_branch: number;
  mood: 'yang' | 'yin' | 'balanced';
  elements: Record<Element, number>;
  /** 본인에게만 보여요 */
  friend_code?: string;
  started_at: string;
}

export interface ServerBirth {
  calendar: 'solar' | 'lunar';
  year: number;
  month: number;
  day: number;
  leap_month: boolean;
  hour: number | null;
  minute: number | null;
  is_public: boolean;
}

export interface ServerWallet {
  coins: number;
  gems: number;
  streak: number;
  last_check_in: string | null;
  fortune_day: string | null;
}

/** 지갑 한 묶음: 코인·보석·출석 + 가진 아이템·쿠폰·연 신년운세 */
export interface ServerWalletFull extends ServerWallet {
  owned: string[];
  coupons: { id: string; kind: CouponKind; used_for: string | null }[];
  unlocked: string[];
}

export interface Me {
  profile: ServerProfile;
  birth: ServerBirth;
  wallet: ServerWalletFull;
  room: DecorState;
}

export type BuyResult = { ok: true; wallet: ServerWallet } | { ok: false; currency: Currency; short: number };
/** 친구에게 보이는 회원 정보 */
export interface FriendCard {
  id: string;
  name: string;
  gender: 'm' | 'f';
  day_stem: number;
  day_branch: number;
  mood: 'yang' | 'yin' | 'balanced';
  elements: Record<Element, number>;
  started_at: string;
  /** 친구가 된 날 (신청이면 신청한 날) */
  since: string;
}

export interface FriendLists {
  code: string;
  max: number;
  friends: FriendCard[];
  incoming: FriendCard[];
  outgoing: FriendCard[];
}

/** 친구 방 놀러가기 */
export interface FriendView extends FriendCard {
  room: DecorState;
  /** 친구가 공개했을 때만 날짜 */
  birth: Pick<ServerBirth, 'calendar' | 'year' | 'month' | 'day' | 'leap_month'> | null;
  /** 오늘 이미 행운 부적을 붙여 줬어요 */
  charmed_today: boolean;
}

/** 받은 행운 부적 (아직 확인 안 한 것) */
export interface Charm { id: string; name: string; coins: number; at: string }
export type CharmResult = { ok: true; wallet: ServerWalletFull } | { ok: false; reason: 'gone' | 'done' | 'short' };

export type UnlockResult = { ok: true; wallet: ServerWalletFull } | { ok: false; currency?: 'gem'; short?: number };
export type FriendRequestResult = 'sent' | 'accepted' | 'not_found' | 'self' | 'already' | 'limit' | 'their_limit';
export type FriendRespondResult = 'accepted' | 'rejected' | 'not_found' | 'limit' | 'their_limit';

/* ───────── 보낼 때: 생년월일 → 서버 모양 (궁합용 기운도 같이 계산해서) ───────── */

export function accountPayload(input: BirthInput, name: string) {
  const saju = computeSaju(input);
  return {
    name,
    gender: input.gender,
    day_stem: saju.day.stem,
    day_branch: saju.day.branch,
    mood: saju.mood,
    elements: saju.elements,
    birth: {
      calendar: input.calendar,
      year: input.year,
      month: input.month,
      day: input.day,
      leap_month: !!input.leapMonth,
      hour: input.hour,
      minute: input.minute,
    },
  };
}

/* ───────── 서버 기능 ───────── */

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const c = db();
  if (!c) throw new Error('서버가 연결되지 않았어요');
  const { data, error } = await c.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const api = {
  /** 내 정보 전부 (가입 전이면 null) */
  me: () => rpc<Me | null>('my_profile'),
  /** 가입: 기존 기기 기록의 '함께한 날'과 방 꾸미기를 이어받을 수 있어요 */
  createAccount: (input: BirthInput, name: string, startedAt?: number, decor?: DecorState) =>
    rpc<Me>('create_account', {
      p: {
        ...accountPayload(input, name),
        started_at: startedAt ? new Date(startedAt).toISOString() : undefined,
        decor,
      },
    }),
  updateMyInfo: (input: BirthInput, name: string) => rpc<Me>('update_my_info', { p: accountPayload(input, name) }),
  setBirthPublic: (v: boolean) => rpc<boolean>('set_birth_public', { v }),

  checkIn: () => rpc<{ coins: number; gems: number; wallet: ServerWallet }>('check_in'),
  claimFortune: () => rpc<{ coins: number; wallet: ServerWallet }>('claim_fortune'),
  buyItem: (id: string) => rpc<BuyResult>('buy_item', { p_item: id }),
  saveRoom: (decor: DecorState) => rpc<DecorState>('save_room', { p_decor: decor }),
  unlockWithGems: (key: string) => rpc<UnlockResult>('unlock_with_gems', { p_key: key }),
  unlockWithCoupon: (key: string) => rpc<UnlockResult>('unlock_with_coupon', { p_key: key }),
  /** 회원 탈퇴: 서버의 내 정보를 모두 지워요 */
  deleteAccount: () => rpc<boolean>('delete_account'),

  myFriends: () => rpc<FriendLists>('my_friends'),
  /** 친구가 아니면 null */
  friendView: (id: string) => rpc<FriendView | null>('friend_view', { p_friend: id }),
  myFriendCode: () => rpc<string>('my_friend_code'),
  sendFriendRequest: (code: string) => rpc<FriendRequestResult>('send_friend_request', { p_code: code }),
  respondFriendRequest: (from: string, accept: boolean) =>
    rpc<FriendRespondResult>('respond_friend_request', { p_from: from, p_accept: accept }),
  removeFriend: (other: string) => rpc<boolean>('remove_friend', { p_other: other }),
  /** 친구가 공개를 켰을 때만 날짜가 와요 (아니면 null) */
  friendBirth: (friend: string) =>
    rpc<Pick<ServerBirth, 'calendar' | 'year' | 'month' | 'day' | 'leap_month'> | null>('friend_birth', { p_friend: friend }),
  /** 행운 부적 붙여 주기: 내 코인 5개가 친구에게 가요 (같은 친구에게 하루 한 번) */
  sendCharm: (friend: string) => rpc<CharmResult>('send_charm', { p_friend: friend }),
  myCharms: () => rpc<Charm[]>('my_charms'),
  ackCharms: () => rpc<boolean>('ack_charms'),
  /** 연인 궁합: 사이트 서버가 계산해요. open=true 면 안 열었을 때 보석으로 열어요 */
  compat: async (friend: string, open: boolean): Promise<CompatResponse> => {
    const c = db();
    if (!c) throw new Error('서버가 연결되지 않았어요');
    const { data } = await c.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error('로그인이 필요해요');
    const res = await fetch('/api/compat', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ friend, open }),
    });
    if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? '궁합을 불러오지 못했어요');
    return res.json();
  },
};
