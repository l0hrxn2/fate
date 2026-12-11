// 로그인: 카카오·구글. 로그인 없이도 지금처럼 쓸 수 있고, 로그인하면 내 정보가 서버에 저장돼요.
// 로그인 중에는 코인·방·쿠폰도 서버에 저장돼요 (store.ts).
import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { api, db, type Me } from './api';
import { loadProfile, saveProfile } from './profile';
import { peekInvite } from './friends';
import type { BirthInput } from './saju';

export type Provider = 'kakao' | 'google';
export const PROVIDER_LABEL: Record<Provider, string> = { kakao: '카카오', google: '구글' };

/** 서버가 연결된 사이트에서만 로그인을 보여 줘요 (미리보기에서는 숨김) */
export const loginAvailable = () => db() !== null;

export async function signIn(provider: Provider) {
  const c = db();
  if (!c) return;
  const { error } = await c.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${window.location.origin}/auth` },
  });
  if (error) throw new Error(error.message);
}

export async function signOut() {
  await db()?.auth.signOut();
}

export interface Account {
  ready: boolean;
  session: Session | null;
  provider: Provider | null;
}

/** 지금 로그인 상태 */
export function useAccount(): Account {
  const [s, setS] = useState<Account>({ ready: false, session: null, provider: null });
  useEffect(() => {
    const c = db();
    const set = (session: Session | null) => setS({
      ready: true,
      session,
      provider: (session?.user.app_metadata.provider as Provider | undefined) ?? null,
    });
    if (!c) { set(null); return; }
    c.auth.getSession().then(({ data }) => set(data.session));
    const { data } = c.auth.onAuthStateChange((_e, session) => set(session));
    return () => data.subscription.unsubscribe();
  }, []);
  return s;
}

/** 서버의 내 정보를 이 기기에도 저장해요 (다른 기기에서 로그인했을 때) */
function keepOnDevice(me: Me) {
  const b = me.birth;
  const input: BirthInput = {
    calendar: b.calendar, year: b.year, month: b.month, day: b.day, leapMonth: b.leap_month,
    hour: b.hour, minute: b.minute, gender: me.profile.gender,
  };
  saveProfile(input, me.profile.name, Date.parse(me.profile.started_at));
}

/**
 * 로그인하고 돌아온 뒤 할 일. 다음에 갈 곳을 알려 줘요.
 * - 이미 가입했으면: 서버 정보를 기기에 저장 → 홈
 * - 처음이고 기기에 기록이 있으면: 이름·생년월일·함께한 날을 서버로 옮겨요 → 홈
 * - 기록이 없거나 이름이 없으면: 정보 입력 화면으로
 */
export async function afterLogin(): Promise<'/home' | '/input' | '/friends'> {
  // 초대 링크로 왔으면 친구 탭으로
  const done = peekInvite() ? '/friends' : '/home';
  const me = await api.me();
  if (me) {
    keepOnDevice(me);
    return done;
  }
  const local = loadProfile();
  if (local?.name) {
    await api.createAccount(local.input, local.name, local.startedAt);
    return done;
  }
  return '/input';
}

/** 정보를 입력·변경했을 때: 로그인 중이면 서버에도 저장해요 */
export async function pushInfo(input: BirthInput, name: string) {
  const c = db();
  if (!c) return;
  const { data } = await c.auth.getSession();
  if (!data.session) return;
  const me = await api.me();
  if (me) await api.updateMyInfo(input, name);
  else await api.createAccount(input, name, loadProfile()?.startedAt);
}
