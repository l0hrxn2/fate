-- 행운 부적 붙여 주기: 친구에게 코인 5개를 보내요
-- 같은 친구에게는 하루(한국 날짜) 한 번. 보내는 사람 코인이 줄고 받는 사람 코인이 늘어요.

insert into public.settings (key, value) values ('charm_coins', 5); -- 부적 하나에 담기는 코인

create table public.charms (
  id bigint generated always as identity primary key,
  sender uuid not null references public.profiles (id) on delete cascade,
  receiver uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  coins integer not null,
  seen boolean not null default false,
  created_at timestamptz not null default now(),
  unique (sender, receiver, day)
);
create index charms_receiver on public.charms (receiver) where not seen;
alter table public.charms enable row level security;
revoke all on public.charms from anon, authenticated;

-- ───────── 부적 붙여 주기 ─────────
-- {ok:true, wallet} | {ok:false, reason:'gone'|'done'|'short'}
create function public.send_charm(p_friend uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  amount integer := public._setting('charm_coins');
  w public.wallets;
  cid bigint;
begin
  if not private.are_friends(uid, p_friend) then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
  select * into w from public.wallets where user_id = uid for update;
  if not found then raise exception '가입 정보가 없어요'; end if;
  if exists (select 1 from public.charms where sender = uid and receiver = p_friend and day = public._today()) then
    return jsonb_build_object('ok', false, 'reason', 'done');
  end if;
  if w.coins < amount then return jsonb_build_object('ok', false, 'reason', 'short'); end if;
  insert into public.charms (sender, receiver, day, coins) values (uid, p_friend, public._today(), amount)
  on conflict (sender, receiver, day) do nothing returning id into cid;
  if cid is null then return jsonb_build_object('ok', false, 'reason', 'done'); end if;
  update public.wallets set coins = coins - amount where user_id = uid;
  update public.wallets set coins = coins + amount where user_id = p_friend;
  return jsonb_build_object('ok', true, 'wallet', public._my_wallet(uid));
end $$;

-- ───────── 아직 확인 안 한 받은 부적 ─────────
create function public.my_charms() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id::text, 'name', p.name, 'coins', c.coins, 'at', c.created_at)
                            order by c.created_at), '[]')
  from public.charms c join public.profiles p on p.id = c.sender
  where c.receiver = public._me() and not c.seen;
$$;

-- '고마워요': 받은 부적 확인
create function public.ack_charms() returns boolean
language sql volatile security definer set search_path = '' as $$
  update public.charms set seen = true where receiver = public._me() and not seen;
  select true;
$$;

-- ───────── 친구 방: 오늘 이미 부적을 붙였는지도 같이 ─────────
create or replace function public.friend_view(p_friend uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select public._public_profile(p) || jsonb_build_object(
    'room', r.decor,
    'since', f.responded_at,
    'birth', (select jsonb_build_object('calendar', b.calendar, 'year', b.year, 'month', b.month, 'day', b.day, 'leap_month', b.leap_month)
              from public.births b where b.user_id = p.id and b.is_public),
    'charmed_today', exists (select 1 from public.charms c
                             where c.sender = public._me() and c.receiver = p.id and c.day = public._today()))
  from public.profiles p
  join public.rooms r on r.user_id = p.id
  join public.friendships f on f.status = 'accepted'
    and least(f.requester, f.addressee) = least(public._me(), p.id)
    and greatest(f.requester, f.addressee) = greatest(public._me(), p.id)
  where p.id = p_friend;
$$;

revoke all on function public.send_charm(uuid), public.my_charms(), public.ack_charms() from public, anon, authenticated;
grant execute on function public.send_charm(uuid), public.my_charms(), public.ack_charms() to authenticated;
