-- 1단계: 접근 규칙
-- 기본은 아무것도 못 해요. 필요한 것만 하나씩 열어요.
-- 코인·보석·아이템·친구 관계는 직접 고칠 수 없고, 서버 기능(다음 파일)으로만 바뀌어요.

-- ───────── 도움 함수: 두 사람이 친구인지 / 신청이라도 오간 사이인지 ─────────
create function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and least(f.requester, f.addressee) = least(a, b)
      and greatest(f.requester, f.addressee) = greatest(a, b)
  );
$$;

create function public.is_connected(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where least(f.requester, f.addressee) = least(a, b)
      and greatest(f.requester, f.addressee) = greatest(a, b)
  );
$$;

revoke all on function public.are_friends(uuid, uuid) from public, anon;
revoke all on function public.is_connected(uuid, uuid) from public, anon;
grant execute on function public.are_friends(uuid, uuid) to authenticated;
grant execute on function public.is_connected(uuid, uuid) to authenticated;
revoke all on function public.new_friend_code() from public, anon, authenticated;

-- ───────── 모든 표: 규칙 켜기, 기본 권한 없애기 ─────────
alter table public.settings enable row level security;
alter table public.items enable row level security;
alter table public.profiles enable row level security;
alter table public.births enable row level security;
alter table public.rooms enable row level security;
alter table public.wallets enable row level security;
alter table public.owned_items enable row level security;
alter table public.friendships enable row level security;

revoke all on public.settings, public.items, public.profiles, public.births, public.rooms,
  public.wallets, public.owned_items, public.friendships from anon, authenticated;

-- ───────── 설정값·아이템 목록: 누구나 읽기 ─────────
grant select on public.settings, public.items to anon, authenticated;
create policy "누구나 읽기" on public.settings for select to anon, authenticated using (true);
create policy "누구나 읽기" on public.items for select to anon, authenticated using (true);

-- ───────── 회원 정보: 나, 그리고 친구(신청 중 포함)만 ─────────
-- 친구 코드·카카오 번호는 아래 my_profile 기능으로 본인만 봐요 (친구에게는 열지 않는 칸)
grant select (id, name, gender, day_stem, day_branch, mood, elements, started_at) on public.profiles to authenticated;
create policy "나와 친구만 읽기" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_connected((select auth.uid()), id));

-- ───────── 생년월일: 본인만 (친구는 friend_birth 기능으로, 공개일 때 날짜만) ─────────
grant select on public.births to authenticated;
create policy "본인만 읽기" on public.births for select to authenticated
  using (user_id = (select auth.uid()));

-- ───────── 방: 나와 친구 ─────────
grant select on public.rooms to authenticated;
create policy "나와 친구만 읽기" on public.rooms for select to authenticated
  using (user_id = (select auth.uid()) or public.are_friends((select auth.uid()), user_id));

-- ───────── 지갑·가진 아이템: 본인만 ─────────
grant select on public.wallets, public.owned_items to authenticated;
create policy "본인만 읽기" on public.wallets for select to authenticated
  using (user_id = (select auth.uid()));
create policy "본인만 읽기" on public.owned_items for select to authenticated
  using (user_id = (select auth.uid()));

-- ───────── 친구 관계: 당사자 둘만 ─────────
grant select on public.friendships to authenticated;
create policy "당사자만 읽기" on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester, addressee));
