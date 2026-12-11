// 연인 궁합 계산 (사이트 서버)
// 친구의 생년월일·태어난 시각은 여기서만 읽고, 화면에는 다 쓴 글만 보내요.
import { createClient } from '@supabase/supabase-js';
import { compatReading, type CompatReading, type Picks } from '@/lib/compat';
import type { ServerWalletFull } from '@/lib/api';
import type { BirthInput } from '@/lib/saju';

export const dynamic = 'force-dynamic';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SECRET = process.env.COMPAT_SERVER_SECRET;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RawBirth {
  calendar: 'solar' | 'lunar'; year: number; month: number; day: number; leap_month: boolean;
  hour: number | null; minute: number | null; gender: 'm' | 'f'; name?: string;
}
type Data =
  | { status: 'gone' }
  | { status: 'locked'; price: number }
  | { status: 'short'; short: number; price: number }
  | { status: 'ok'; wallet: ServerWalletFull; me: RawBirth; friend: RawBirth; picks: Picks | null; others: Picks[] };

export type CompatResponse =
  | { status: 'gone' }
  | { status: 'locked'; price: number }
  | { status: 'short'; short: number; price: number }
  | { status: 'ok'; wallet: ServerWalletFull; name: string; reading: CompatReading };

const toInput = (b: RawBirth): BirthInput => ({
  calendar: b.calendar, year: b.year, month: b.month, day: b.day, leapMonth: b.leap_month,
  hour: b.hour, minute: b.hour === null ? null : (b.minute ?? 0), gender: b.gender,
});

const fail = (status: number, message: string) => Response.json({ error: message }, { status });

export async function POST(req: Request) {
  if (!URL || !KEY || !SECRET) return fail(503, '지금은 궁합을 볼 수 없어요');
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return fail(401, '로그인이 필요해요');
  const body = (await req.json().catch(() => null)) as { friend?: unknown; open?: unknown } | null;
  const friend = typeof body?.friend === 'string' ? body.friend : '';
  if (!UUID.test(friend)) return fail(400, '잘못된 요청이에요');

  const sb = createClient(URL, KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await sb.rpc('compat_love_data', { p_secret: SECRET, p_friend: friend, p_open: body?.open === true });
  if (error) return fail(error.code === '28000' ? 401 : 500, '궁합을 불러오지 못했어요');
  const d = data as Data;
  if (d.status !== 'ok') return Response.json(d satisfies CompatResponse);

  const { sub } = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()) as { sub: string };
  const { reading, picks } = compatReading(toInput(d.me), toInput(d.friend), d.friend.name ?? '', `${sub}|${friend}`, d.picks, d.others);
  if (JSON.stringify(picks) !== JSON.stringify(d.picks)) {
    await sb.rpc('compat_love_save', { p_secret: SECRET, p_friend: friend, p_picks: picks });
  }
  const out: CompatResponse = { status: 'ok', wallet: d.wallet, name: d.friend.name ?? '', reading };
  return Response.json(out, { headers: { 'cache-control': 'no-store' } });
}
