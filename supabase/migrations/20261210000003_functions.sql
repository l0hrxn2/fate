-- 1단계: 서버 기능
-- 코인·보석·아이템·친구 관계는 이 기능들로만 바뀌어요. 날짜는 모두 한국 시간 기준이에요.

-- ───────── 도움 함수 ─────────
create function public._me() returns uuid
language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception '로그인이 필요해요' using errcode = '28000'; end if;
  return auth.uid();
end $$;

create function public._today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Seoul')::date $$;

create function public._setting(k text) returns integer
language sql stable security definer set search_path = '' as $$ select value from public.settings where key = k $$;

-- 오행 개수: {"wood":n,"fire":n,"earth":n,"metal":n,"water":n}
create function public._check_elements(e jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare k text;
begin
  if jsonb_typeof(e) <> 'object' then raise exception '기운 정보가 이상해요'; end if;
  foreach k in array array['wood', 'fire', 'earth', 'metal', 'water'] loop
    if jsonb_typeof(e -> k) <> 'number' or (e ->> k)::numeric < 0 then raise exception '기운 정보가 이상해요'; end if;
  end loop;
  return jsonb_build_object('wood', e -> 'wood', 'fire', e -> 'fire', 'earth', e -> 'earth', 'metal', e -> 'metal', 'water', e -> 'water');
end $$;

-- 방 꾸미기 검사: 칸마다 그 탭의 아이템이고, 기본이거나 산 것만
create function public._check_decor(uid uuid, d jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  slots constant text[][] := array[
    array['floor', 'floor'], array['wall', 'wall'], array['furniture', 'furniture'], array['rug', 'rug'],
    array['wallDeco', 'wallDeco'], array['sill', 'prop'], array['floorProp', 'prop']];
  defaults constant jsonb := '{"floor":"wood","wall":"stripe","furniture":"bookshelf","rug":"round","wallDeco":"frame","sill":null,"floorProp":"plant"}';
  out jsonb := '{}';
  s text[];
  v jsonb;
begin
  if d is null then return defaults; end if;
  if jsonb_typeof(d) <> 'object' then raise exception '방 정보가 이상해요'; end if;
  foreach s slice 1 in array slots loop
    v := coalesce(d -> s[1], defaults -> s[1]);
    if jsonb_typeof(v) = 'null' then
      if s[2] <> 'prop' then raise exception '% 칸은 비울 수 없어요', s[1]; end if;
    elsif not exists (
      select 1 from public.items i
      where i.id = v #>> '{}' and i.tab = s[2]
        and (i.tier = 'free' or exists (select 1 from public.owned_items o where o.user_id = uid and o.item_id = i.id))
    ) then
      raise exception '% 칸에 놓을 수 없는 아이템이에요', s[1];
    end if;
    out := out || jsonb_build_object(s[1], v);
  end loop;
  return out;
end $$;

-- 생년월일 칸 채우기 (p 안의 birth)
create function public._birth_row(b jsonb) returns public.births
language plpgsql immutable set search_path = '' as $$
declare r public.births;
begin
  r.calendar := b ->> 'calendar';
  r.year := (b ->> 'year')::smallint;
  r.month := (b ->> 'month')::smallint;
  r.day := (b ->> 'day')::smallint;
  r.leap_month := coalesce((b ->> 'leap_month')::boolean, false);
  r.hour := (b ->> 'hour')::smallint;
  r.minute := (b ->> 'minute')::smallint;
  return r;
end $$;

-- ───────── 내 정보 한 번에 (친구 코드·생년월일·지갑 포함, 본인만) ─────────
create function public.my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'profile', to_jsonb(p) - 'kakao_id',
    'birth', to_jsonb(b) - 'user_id',
    'wallet', to_jsonb(w) - 'user_id',
    'room', r.decor,
    'owned', coalesce((select jsonb_agg(o.item_id order by o.item_id) from public.owned_items o where o.user_id = p.id), '[]')
  )
  from public.profiles p
  join public.births b on b.user_id = p.id
  join public.wallets w on w.user_id = p.id
  join public.rooms r on r.user_id = p.id
  where p.id = public._me();
$$;

-- ───────── 가입: 회원 정보·생년월일·방·지갑을 한 번에 만들어요 ─────────
-- p: {name, gender, day_stem, day_branch, mood, elements, birth:{calendar,year,month,day,leap_month,hour,minute}, started_at?, decor?}
create function public.create_account(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  b public.births;
  started timestamptz := coalesce((p ->> 'started_at')::timestamptz, now());
begin
  if exists (select 1 from public.profiles where id = uid) then raise exception '이미 가입했어요'; end if;
  -- 휴대폰에 저장된 '함께한 날'을 이어받되, 미래나 너무 먼 과거는 안 돼요
  if started > now() or started < timestamptz '2026-01-01' then started := now(); end if;

  insert into public.profiles (id, name, gender, day_stem, day_branch, mood, elements, started_at)
  values (uid, btrim(p ->> 'name'), p ->> 'gender', (p ->> 'day_stem')::smallint, (p ->> 'day_branch')::smallint,
          p ->> 'mood', public._check_elements(p -> 'elements'), started);

  b := public._birth_row(p -> 'birth');
  b.user_id := uid;
  b.is_public := false;
  insert into public.births select b.*;

  insert into public.wallets (user_id, coins) values (uid, public._setting('start'));
  -- 처음엔 기본 아이템만 가지고 있어서, 방도 기본 아이템만 놓을 수 있어요
  insert into public.rooms (user_id, decor) values (uid, public._check_decor(uid, p -> 'decor'));
  return public.my_profile();
end $$;

-- ───────── 정보 변경: 이름·성별·생년월일 (공개 여부는 그대로) ─────────
create function public.update_my_info(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  b public.births := public._birth_row(p -> 'birth');
begin
  update public.profiles set
    name = btrim(p ->> 'name'), gender = p ->> 'gender',
    day_stem = (p ->> 'day_stem')::smallint, day_branch = (p ->> 'day_branch')::smallint,
    mood = p ->> 'mood', elements = public._check_elements(p -> 'elements')
  where id = uid;
  if not found then raise exception '가입 정보가 없어요'; end if;
  update public.births set
    calendar = b.calendar, year = b.year, month = b.month, day = b.day,
    leap_month = b.leap_month, hour = b.hour, minute = b.minute
  where user_id = uid;
  return public.my_profile();
end $$;

-- ───────── 생년월일 공개 켜기/끄기 ─────────
create function public.set_birth_public(v boolean) returns boolean
language sql volatile security definer set search_path = '' as $$
  update public.births set is_public = v where user_id = public._me() returning is_public;
$$;

-- ───────── 출석: 하루 1번 코인, 연속 출석을 채우면 보석 ─────────
create function public.check_in() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  w public.wallets;
  today date := public._today();
  days integer := public._setting('streak_days');
  got_coins integer := 0;
  got_gems integer := 0;
begin
  select * into w from public.wallets where user_id = uid for update;
  if not found then raise exception '가입 정보가 없어요'; end if;
  if w.last_check_in is distinct from today then
    w.streak := (case when w.last_check_in = today - 1 then w.streak % days else 0 end) + 1;
    got_coins := public._setting('check_in');
    if w.streak = days then got_gems := public._setting('streak_gems'); end if;
    update public.wallets set coins = coins + got_coins, gems = gems + got_gems, streak = w.streak, last_check_in = today
    where user_id = uid returning * into w;
  end if;
  return jsonb_build_object('coins', got_coins, 'gems', got_gems, 'wallet', to_jsonb(w) - 'user_id');
end $$;

-- ───────── 오늘의 운세 보상: 하루 1번 ─────────
create function public.claim_fortune() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  w public.wallets;
  today date := public._today();
  got integer := 0;
begin
  select * into w from public.wallets where user_id = uid for update;
  if not found then raise exception '가입 정보가 없어요'; end if;
  if w.fortune_day is distinct from today then
    got := public._setting('fortune');
    update public.wallets set coins = coins + got, fortune_day = today where user_id = uid returning * into w;
  end if;
  return jsonb_build_object('coins', got, 'wallet', to_jsonb(w) - 'user_id');
end $$;

-- ───────── 아이템 사기: 가격 확인 → 차감 → 가진 아이템에 추가 ─────────
-- 모자라면 {ok:false, currency, short}
create function public.buy_item(p_item text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  it public.items;
  w public.wallets;
  cost integer;
  cur text;
  have integer;
begin
  select * into it from public.items where id = p_item;
  if not found then raise exception '없는 아이템이에요'; end if;
  select * into w from public.wallets where user_id = uid for update;
  if not found then raise exception '가입 정보가 없어요'; end if;
  if it.tier = 'free' or exists (select 1 from public.owned_items where user_id = uid and item_id = it.id) then
    return jsonb_build_object('ok', true, 'wallet', to_jsonb(w) - 'user_id');
  end if;
  cur := case when it.tier = 'gem' then 'gem' else 'coin' end;
  cost := public._setting('price_' || it.tier);
  have := case when cur = 'gem' then w.gems else w.coins end;
  if have < cost then
    return jsonb_build_object('ok', false, 'currency', cur, 'short', cost - have);
  end if;
  update public.wallets set
    coins = coins - case when cur = 'coin' then cost else 0 end,
    gems = gems - case when cur = 'gem' then cost else 0 end
  where user_id = uid returning * into w;
  insert into public.owned_items (user_id, item_id) values (uid, it.id);
  return jsonb_build_object('ok', true, 'wallet', to_jsonb(w) - 'user_id');
end $$;

-- ───────── 방 저장: 가진 아이템만 놓을 수 있어요 ─────────
create function public.save_room(p_decor jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  d jsonb := public._check_decor(uid, p_decor);
begin
  update public.rooms set decor = d, updated_at = now() where user_id = uid;
  if not found then raise exception '가입 정보가 없어요'; end if;
  return d;
end $$;

-- ───────── 친구 ─────────
create function public._friend_count(uid uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.friendships f where f.status = 'accepted' and uid in (f.requester, f.addressee);
$$;

-- 친구 코드로 신청. 상대도 나에게 신청해 둔 상태면 바로 친구가 돼요.
-- 결과: sent(신청함) accepted(바로 친구) not_found self already limit their_limit
create function public.send_friend_request(p_code text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  other uuid;
  rel public.friendships;
  maxn integer := public._setting('friend_max');
begin
  select id into other from public.profiles where friend_code = upper(btrim(p_code));
  if other is null then return 'not_found'; end if;
  if other = uid then return 'self'; end if;
  select * into rel from public.friendships f
  where least(f.requester, f.addressee) = least(uid, other) and greatest(f.requester, f.addressee) = greatest(uid, other)
  for update;
  if found then
    if rel.status = 'accepted' or rel.requester = uid then return 'already'; end if;
    -- 상대가 먼저 신청해 둔 경우: 수락
    if public._friend_count(uid) >= maxn then return 'limit'; end if;
    if public._friend_count(other) >= maxn then return 'their_limit'; end if;
    update public.friendships set status = 'accepted', responded_at = now() where id = rel.id;
    return 'accepted';
  end if;
  if public._friend_count(uid) >= maxn then return 'limit'; end if;
  insert into public.friendships (requester, addressee) values (uid, other);
  return 'sent';
end $$;

-- 받은 신청 수락/거절. 결과: accepted rejected not_found limit their_limit
create function public.respond_friend_request(p_from uuid, p_accept boolean) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  rel public.friendships;
  maxn integer := public._setting('friend_max');
begin
  select * into rel from public.friendships
  where requester = p_from and addressee = uid and status = 'pending' for update;
  if not found then return 'not_found'; end if;
  if not p_accept then
    delete from public.friendships where id = rel.id;
    return 'rejected';
  end if;
  if public._friend_count(uid) >= maxn then return 'limit'; end if;
  if public._friend_count(p_from) >= maxn then return 'their_limit'; end if;
  update public.friendships set status = 'accepted', responded_at = now() where id = rel.id;
  return 'accepted';
end $$;

-- 친구 끊기 (보낸 신청 취소도 같아요)
create function public.remove_friend(p_other uuid) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := public._me();
begin
  delete from public.friendships f
  where least(f.requester, f.addressee) = least(uid, p_other) and greatest(f.requester, f.addressee) = greatest(uid, p_other);
  return found;
end $$;

-- 친구의 생년월일: 친구가 공개를 켰을 때만, 날짜만 (시간은 안 보여요)
create function public.friend_birth(p_friend uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('calendar', b.calendar, 'year', b.year, 'month', b.month, 'day', b.day, 'leap_month', b.leap_month)
  from public.births b
  where b.user_id = p_friend and b.is_public and public.are_friends(public._me(), p_friend);
$$;

-- 내 친구 코드
create function public.my_friend_code() returns text
language sql stable security definer set search_path = '' as $$
  select friend_code from public.profiles where id = public._me();
$$;

-- ───────── 권한: 로그인한 사람만 위 기능을 쓸 수 있어요 (밑줄로 시작하는 도움 함수는 닫아 둬요) ─────────
revoke all on function
  public._me(), public._today(), public._setting(text), public._check_elements(jsonb), public._check_decor(uuid, jsonb),
  public._birth_row(jsonb), public._friend_count(uuid),
  public.my_profile(), public.create_account(jsonb), public.update_my_info(jsonb), public.set_birth_public(boolean),
  public.check_in(), public.claim_fortune(), public.buy_item(text), public.save_room(jsonb),
  public.send_friend_request(text), public.respond_friend_request(uuid, boolean), public.remove_friend(uuid),
  public.friend_birth(uuid), public.my_friend_code()
from public, anon, authenticated;

grant execute on function
  public.my_profile(), public.create_account(jsonb), public.update_my_info(jsonb), public.set_birth_public(boolean),
  public.check_in(), public.claim_fortune(), public.buy_item(text), public.save_room(jsonb),
  public.send_friend_request(text), public.respond_friend_request(uuid, boolean), public.remove_friend(uuid),
  public.friend_birth(uuid), public.my_friend_code()
to authenticated;
