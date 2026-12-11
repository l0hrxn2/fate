-- 연인 궁합
-- 궁합은 사이트 서버(/api/compat)가 계산해요. 친구의 생년월일·태어난 시각은 그 서버만 읽을 수 있고,
-- 화면(브라우저)으로는 계산이 끝난 글만 가요. 사이트 서버는 비밀 열쇠로 자기를 증명해요.
-- 비밀 열쇠의 해시는 이 파일에 적지 않고 서버에 따로 넣어요.

insert into public.settings (key, value) values ('compat_love', 30); -- 연인 궁합 (보석, 친구 한 명마다)

-- 사이트 서버 열쇠 (해시만 저장)
create table private.server_keys (
  name text primary key,
  hash text not null
);
revoke all on private.server_keys from public, anon, authenticated;

create function private._server_ok(p_secret text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(p_secret, '') <> '' and exists (
    select 1 from private.server_keys
    where name = 'compat' and hash = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex'));
$$;
revoke all on function private._server_ok(text) from public, anon, authenticated;

-- 고른 문장 버전: 같은 궁합은 늘 같은 글이 나오고, 다른 친구와의 궁합과는 덜 겹치게 해요
create table public.compat_readings (
  viewer uuid not null references public.profiles (id) on delete cascade,
  friend uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('love')),
  picks jsonb not null,
  created_at timestamptz not null default now(),
  primary key (viewer, friend, kind)
);
alter table public.compat_readings enable row level security;
revoke all on public.compat_readings from anon, authenticated;

-- ───────── 연인 궁합 자료: 사이트 서버만 불러요 ─────────
-- p_open = true 이면 아직 안 열었을 때 보석으로 열어요.
-- 돌려주는 것: {status:'gone'} | {status:'locked', price} | {status:'short', short, price} | {status:'ok', ...}
create function public.compat_love_data(p_secret text, p_friend uuid, p_open boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  cost integer := public._setting('compat_love');
  k text := 'compat.love.' || p_friend::text;
  w public.wallets;
begin
  if not private._server_ok(p_secret) then raise exception '허용되지 않은 요청이에요'; end if;
  if not private.are_friends(uid, p_friend) then return jsonb_build_object('status', 'gone'); end if;

  if not exists (select 1 from public.unlocks where user_id = uid and key = k) then
    if not p_open then return jsonb_build_object('status', 'locked', 'price', cost); end if;
    select * into w from public.wallets where user_id = uid for update;
    if not found then raise exception '가입 정보가 없어요'; end if;
    if w.gems < cost then
      return jsonb_build_object('status', 'short', 'short', cost - w.gems, 'price', cost);
    end if;
    update public.wallets set gems = gems - cost where user_id = uid;
    insert into public.unlocks (user_id, key) values (uid, k) on conflict do nothing;
  end if;

  return jsonb_build_object(
    'status', 'ok',
    'wallet', public._my_wallet(uid),
    'me', (select (to_jsonb(b) - 'user_id' - 'is_public') || jsonb_build_object('gender', p.gender)
           from public.births b join public.profiles p on p.id = b.user_id where b.user_id = uid),
    'friend', (select (to_jsonb(b) - 'user_id' - 'is_public') || jsonb_build_object('gender', p.gender, 'name', p.name)
               from public.births b join public.profiles p on p.id = b.user_id where b.user_id = p_friend),
    'picks', (select c.picks from public.compat_readings c where c.viewer = uid and c.friend = p_friend and c.kind = 'love'),
    'others', coalesce((select jsonb_agg(c.picks) from public.compat_readings c
                        where c.viewer = uid and c.friend <> p_friend and c.kind = 'love'), '[]'));
end $$;

-- 처음 계산할 때 고른 문장 버전을 저장해요
create function public.compat_love_save(p_secret text, p_friend uuid, p_picks jsonb) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := public._me();
begin
  if not private._server_ok(p_secret) then raise exception '허용되지 않은 요청이에요'; end if;
  if jsonb_typeof(p_picks) <> 'object' or length(p_picks::text) > 4000 then raise exception '잘못된 값이에요'; end if;
  if not exists (select 1 from public.unlocks where user_id = uid and key = 'compat.love.' || p_friend::text) then
    return false;
  end if;
  insert into public.compat_readings (viewer, friend, kind, picks) values (uid, p_friend, 'love', p_picks)
  on conflict (viewer, friend, kind) do update set picks = excluded.picks;
  return true;
end $$;

revoke all on function public.compat_love_data(text, uuid, boolean), public.compat_love_save(text, uuid, jsonb)
from public, anon, authenticated;
grant execute on function public.compat_love_data(text, uuid, boolean), public.compat_love_save(text, uuid, jsonb)
to authenticated;
