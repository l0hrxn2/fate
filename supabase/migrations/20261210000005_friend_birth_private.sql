-- friend_birth 가 옮긴 친구 확인 함수를 쓰도록
create or replace function public.friend_birth(p_friend uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('calendar', b.calendar, 'year', b.year, 'month', b.month, 'day', b.day, 'leap_month', b.leap_month)
  from public.births b
  where b.user_id = p_friend and b.is_public and private.are_friends(public._me(), p_friend);
$$;
