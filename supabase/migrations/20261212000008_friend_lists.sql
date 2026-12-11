-- 4단계: 친구 탭에서 쓰는 목록·친구 방
-- 친구에게 보이는 것: 이름, 성별, 캐릭터(일간·일지), 음양 분위기, 오행 개수, 함께한 날, 꾸민 방
-- 생년월일은 친구가 공개했을 때만 날짜만 (friend_view 의 birth)

-- 회원 정보 중 친구에게 보여 주는 칸만
create function public._public_profile(p public.profiles) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'name', p.name, 'gender', p.gender, 'day_stem', p.day_stem, 'day_branch', p.day_branch,
                            'mood', p.mood, 'elements', p.elements, 'started_at', p.started_at);
$$;

-- ───────── 친구 탭: 내 코드, 친구, 받은 신청, 보낸 신청 ─────────
create function public.my_friends() returns jsonb
language sql stable security definer set search_path = '' as $$
  with me as (select public._me() as uid)
  select jsonb_build_object(
    'code', (select p.friend_code from public.profiles p where p.id = me.uid),
    'max', public._setting('friend_max'),
    'friends', coalesce((
      select jsonb_agg(public._public_profile(p) || jsonb_build_object('since', f.responded_at) order by f.responded_at desc)
      from public.friendships f
      join public.profiles p on p.id = case when f.requester = me.uid then f.addressee else f.requester end
      where f.status = 'accepted' and me.uid in (f.requester, f.addressee)), '[]'),
    'incoming', coalesce((
      select jsonb_agg(public._public_profile(p) || jsonb_build_object('since', f.created_at) order by f.created_at desc)
      from public.friendships f join public.profiles p on p.id = f.requester
      where f.status = 'pending' and f.addressee = me.uid), '[]'),
    'outgoing', coalesce((
      select jsonb_agg(public._public_profile(p) || jsonb_build_object('since', f.created_at) order by f.created_at desc)
      from public.friendships f join public.profiles p on p.id = f.addressee
      where f.status = 'pending' and f.requester = me.uid), '[]'))
  from me;
$$;

-- ───────── 친구 방 놀러가기: 친구일 때만 (아니면 null) ─────────
create function public.friend_view(p_friend uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select public._public_profile(p) || jsonb_build_object(
    'room', r.decor,
    'since', f.responded_at,
    'birth', (select jsonb_build_object('calendar', b.calendar, 'year', b.year, 'month', b.month, 'day', b.day, 'leap_month', b.leap_month)
              from public.births b where b.user_id = p.id and b.is_public))
  from public.profiles p
  join public.rooms r on r.user_id = p.id
  join public.friendships f on f.status = 'accepted'
    and least(f.requester, f.addressee) = least(public._me(), p.id)
    and greatest(f.requester, f.addressee) = greatest(public._me(), p.id)
  where p.id = p_friend;
$$;

revoke all on function public._public_profile(public.profiles), public.my_friends(), public.friend_view(uuid)
from public, anon, authenticated;
grant execute on function public.my_friends(), public.friend_view(uuid) to authenticated;
