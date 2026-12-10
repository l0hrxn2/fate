-- 친구 확인 도움 함수는 접근 규칙 안에서만 쓰고, 바깥(API)에서는 부를 수 없게 숨겨요.
-- (public 에 있으면 누구나 "두 사람이 친구인지" 물어볼 수 있어서)
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

alter function public.are_friends(uuid, uuid) set schema private;
alter function public.is_connected(uuid, uuid) set schema private;
