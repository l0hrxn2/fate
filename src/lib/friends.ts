// 친구: 초대 링크, 신청 결과 안내, 친구 캐릭터 정보
import type { FriendCard, FriendRequestResult, FriendRespondResult } from './api';
import { STEMS } from './saju';
import { STEM_TYPES } from './types';

const INVITE = 'fate.invite';

/** 초대 링크로 들어온 코드를 기억해 둬요 (캐릭터를 만들거나 로그인한 뒤에 써요) */
export function saveInvite(code: string) {
  const c = cleanCode(code);
  if (c.length !== 8) return;
  try { localStorage.setItem(INVITE, c); } catch { /* 무시 */ }
}
export function peekInvite(): string | null {
  try { return localStorage.getItem(INVITE); } catch { return null; }
}
export function clearInvite() {
  try { localStorage.removeItem(INVITE); } catch { /* 무시 */ }
}

/** 코드: 대문자로, 글자·숫자만 */
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

export const inviteLink = (code: string, origin = window.location.origin) => `${origin}/friends?code=${code}`;
export const inviteText = (code: string) => `여운에서 친구해요! 내 친구 코드는 ${code} 예요.`;

export const REQUEST_MSG: Record<FriendRequestResult, string> = {
  sent: '친구 신청을 보냈어요',
  accepted: '친구가 됐어요! 🎉',
  not_found: '그런 코드를 가진 사람이 없어요',
  self: '내 코드예요. 친구 코드를 넣어 주세요',
  already: '이미 친구이거나 신청을 보냈어요',
  limit: '친구는 100명까지예요',
  their_limit: '상대의 친구가 꽉 찼어요',
};

export const RESPOND_MSG: Record<FriendRespondResult, string> = {
  accepted: '친구가 됐어요! 🎉',
  rejected: '신청을 거절했어요',
  not_found: '이미 처리된 신청이에요',
  limit: '친구는 100명까지예요',
  their_limit: '상대의 친구가 꽉 찼어요',
};

/** 친구 캐릭터: 그림, 이름, 색 */
export function friendCharacter(f: Pick<FriendCard, 'day_stem' | 'gender' | 'mood'>) {
  const t = STEM_TYPES[f.day_stem];
  return {
    type: t,
    image: `characters/${t.file}-${f.gender}.png`,
    sit: `characters/sit/${t.file}-${f.gender}.webp`,
    label: `${STEMS[f.day_stem]} ${t.ko}`,
    title: t.titles[f.mood],
  };
}

/** 친구가 된 지 며칠 (한국 날짜 기준, 첫날은 1일) */
export function daysSince(iso: string, now = Date.now()) {
  const kst = (t: number) => Math.floor((t + 9 * 3600e3) / 86400e3);
  return kst(now) - kst(Date.parse(iso)) + 1;
}

/* ───────── 행운 부적 ───────── */

/** 부적 하나에 받는 사람에게 생기는 코인 (서버 설정 charm_coins 와 같아요) */
export const CHARM_COINS = 2;
/** 부적으로 하루에 얻는 코인 최대 (서버 설정 charm_daily_max 와 같아요) */
export const CHARM_DAILY_MAX = 10;

/** 받은 부적 카드 제목: 두 명까지는 이름을 다, 셋부터는 '외 N명' */
export function charmHeadline(names: string[]) {
  const shown = names.slice(0, 2).map((n) => `${n}님`).join(', ');
  const rest = names.length - 2;
  return { shown, rest: rest > 0 ? rest : 0 };
}

/** 오전 9:12 */
export function charmTime(iso: string) {
  const d = new Date(iso);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${m}`;
}
