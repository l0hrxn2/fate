// 서버(Supabase)와 주고받는 일은 모두 이 파일에서 해요.
// 로그인과 내 정보(이름·생년월일)는 서버를 써요. 코인·방 꾸미기는 3단계에서 서버로 옮겨요.
// 코인·보석·아이템·친구는 서버 기능(rpc)으로만 바뀌고, 숫자 검사도 서버가 해요.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DecorState } from './decor';
import { computeSaju, type BirthInput, type Element } from './saju';
import type { Currency } from './wallet';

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

export interface Me {
  profile: ServerProfile;
  birth: ServerBirth;
  wallet: ServerWallet;
  room: DecorState;
  owned: string[];
}

export type BuyResult = { ok: true; wallet: ServerWallet } | { ok: false; currency: Currency; short: number };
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

  myFriendCode: () => rpc<string>('my_friend_code'),
  sendFriendRequest: (code: string) => rpc<FriendRequestResult>('send_friend_request', { p_code: code }),
  respondFriendRequest: (from: string, accept: boolean) =>
    rpc<FriendRespondResult>('respond_friend_request', { p_from: from, p_accept: accept }),
  removeFriend: (other: string) => rpc<boolean>('remove_friend', { p_other: other }),
  /** 친구가 공개를 켰을 때만 날짜가 와요 (아니면 null) */
  friendBirth: (friend: string) =>
    rpc<Pick<ServerBirth, 'calendar' | 'year' | 'month' | 'day' | 'leap_month'> | null>('friend_birth', { p_friend: friend }),
};
