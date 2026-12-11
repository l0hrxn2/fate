-- 3단계: 쿠폰, 2027 신년운세 열기, 회원 탈퇴
-- 숫자는 src/lib/wallet.ts 의 NY_PRICE·START_COUPONS 와 같아요.

insert into public.settings (key, value) values
  ('ny_overall', 50),   -- 올해 전체 흐름 (보석)
  ('ny_field', 30),     -- 분야별 운세 하나 (보석)
  ('ny_monthly', 50);   -- 월별 상세 (보석)

-- ───────── 쿠폰: field = 분야별 운세 하나, overall = 올해 전체 흐름 ─────────
create table public.coupons (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('field', 'overall')),
  used_for text,
  created_at timestamptz not null default now()
);
create index coupons_user on public.coupons (user_id);

-- ───────── 연 신년운세 항목 ─────────
create table public.unlocks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  key text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.coupons enable row level security;
alter table public.unlocks enable row level security;
revoke all on public.coupons, public.unlocks from anon, authenticated;
grant select on public.coupons, public.unlocks to authenticated;
create policy "본인만 읽기" on public.coupons for select to authenticated using (user_id = (select auth.uid()));
create policy "본인만 읽기" on public.unlocks for select to authenticated using (user_id = (select auth.uid()));

-- 처음 선물 쿠폰: 분야별 2장, 전체 흐름 1장
create function public._give_start_coupons(uid uuid) returns void
language sql volatile security definer set search_path = '' as $$
  insert into public.coupons (user_id, kind) values (uid, 'field'), (uid, 'field'), (uid, 'overall');
$$;

-- 이미 가입한 사람도 받아요
select public._give_start_coupons(p.id) from public.profiles p
where not exists (select 1 from public.coupons c where c.user_id = p.id);

-- 잠금 이름 확인. 쿠폰 종류(없으면 null)와 가격을 알려 줘요
create function public._ny_lock(k text, out kind text, out cost integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if k = 'ny2027.overall' then kind := 'overall'; cost := public._setting('ny_overall');
  elsif k = 'ny2027.monthly' then kind := null; cost := public._setting('ny_monthly');
  elsif k in ('ny2027.field.love', 'ny2027.field.work', 'ny2027.field.study', 'ny2027.field.money', 'ny2027.field.health') then
    kind := 'field'; cost := public._setting('ny_field');
  else raise exception '없는 항목이에요';
  end if;
end $$;

-- 지갑 한 묶음: 코인·보석·출석 + 가진 아이템·쿠폰·연 항목
create function public._my_wallet(uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select (to_jsonb(w) - 'user_id') || jsonb_build_object(
    'owned', coalesce((select jsonb_agg(o.item_id order by o.item_id) from public.owned_items o where o.user_id = uid), '[]'),
    'coupons', coalesce((select jsonb_agg(jsonb_build_object('id', c.id::text, 'kind', c.kind, 'used_for', c.used_for) order by c.id)
                         from public.coupons c where c.user_id = uid), '[]'),
    'unlocked', coalesce((select jsonb_agg(u.key order by u.created_at) from public.unlocks u where u.user_id = uid), '[]'))
  from public.wallets w where w.user_id = uid;
$$;

-- ───────── 내 정보: 쿠폰·연 항목도 같이 ─────────
create or replace function public.my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'profile', to_jsonb(p),
    'birth', to_jsonb(b) - 'user_id',
    'wallet', public._my_wallet(p.id),
    'room', r.decor
  )
  from public.profiles p
  join public.births b on b.user_id = p.id
  join public.rooms r on r.user_id = p.id
  where p.id = public._me();
$$;

-- ───────── 가입: 시작 쿠폰도 줘요 ─────────
create or replace function public.create_account(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  b public.births;
  started timestamptz := coalesce((p ->> 'started_at')::timestamptz, now());
begin
  if exists (select 1 from public.profiles where id = uid) then raise exception '이미 가입했어요'; end if;
  if started > now() or started < timestamptz '2026-01-01' then started := now(); end if;

  insert into public.profiles (id, name, gender, day_stem, day_branch, mood, elements, started_at)
  values (uid, btrim(p ->> 'name'), p ->> 'gender', (p ->> 'day_stem')::smallint, (p ->> 'day_branch')::smallint,
          p ->> 'mood', public._check_elements(p -> 'elements'), started);

  b := public._birth_row(p -> 'birth');
  b.user_id := uid;
  b.is_public := false;
  insert into public.births select b.*;

  insert into public.wallets (user_id, coins) values (uid, public._setting('start'));
  insert into public.rooms (user_id, decor) values (uid, public._check_decor(uid, p -> 'decor'));
  perform public._give_start_coupons(uid);
  return public.my_profile();
end $$;

-- ───────── 신년운세 열기: 보석으로 ─────────
-- 모자라면 {ok:false, currency:'gem', short}
create function public.unlock_with_gems(p_key text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  lk record;
  w public.wallets;
begin
  select * into lk from public._ny_lock(p_key);
  select * into w from public.wallets where user_id = uid for update;
  if not found then raise exception '가입 정보가 없어요'; end if;
  if exists (select 1 from public.unlocks where user_id = uid and key = p_key) then
    return jsonb_build_object('ok', true, 'wallet', public._my_wallet(uid));
  end if;
  if w.gems < lk.cost then
    return jsonb_build_object('ok', false, 'currency', 'gem', 'short', lk.cost - w.gems);
  end if;
  update public.wallets set gems = gems - lk.cost where user_id = uid;
  insert into public.unlocks (user_id, key) values (uid, p_key);
  return jsonb_build_object('ok', true, 'wallet', public._my_wallet(uid));
end $$;

-- ───────── 신년운세 열기: 쿠폰으로 ─────────
-- 쓸 쿠폰이 없으면 {ok:false}
create function public.unlock_with_coupon(p_key text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  lk record;
  cid bigint;
begin
  select * into lk from public._ny_lock(p_key);
  perform 1 from public.wallets where user_id = uid for update;
  if not found then raise exception '가입 정보가 없어요'; end if;
  if exists (select 1 from public.unlocks where user_id = uid and key = p_key) then
    return jsonb_build_object('ok', true, 'wallet', public._my_wallet(uid));
  end if;
  select id into cid from public.coupons
  where user_id = uid and kind = lk.kind and used_for is null order by id limit 1;
  if cid is null then return jsonb_build_object('ok', false); end if;
  update public.coupons set used_for = p_key where id = cid;
  insert into public.unlocks (user_id, key) values (uid, p_key);
  return jsonb_build_object('ok', true, 'wallet', public._my_wallet(uid));
end $$;

-- ───────── 회원 탈퇴: 로그인 계정을 지우면 회원 정보·생년월일·방·지갑·쿠폰·친구 관계가 모두 같이 지워져요 ─────────
create function public.delete_account() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := public._me();
begin
  delete from auth.users where id = uid;
  return found;
end $$;

-- ───────── 권한 ─────────
revoke all on function
  public._give_start_coupons(uuid), public._ny_lock(text), public._my_wallet(uuid),
  public.unlock_with_gems(text), public.unlock_with_coupon(text), public.delete_account()
from public, anon, authenticated;

grant execute on function public.unlock_with_gems(text), public.unlock_with_coupon(text), public.delete_account()
to authenticated;
