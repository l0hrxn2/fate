-- 행운 부적 바꿈: 보내는 사람 코인은 줄지 않고, 받는 사람에게 코인 2개가 생겨요.
-- 부적은 한도 없이 받지만, 부적으로 얻는 코인은 받는 사람 기준 하루(한국 날짜) 최대 10개예요.
-- charms.coins 에는 실제로 들어간 코인을 적어요 (한도를 넘으면 0).

update public.settings set value = 2 where key = 'charm_coins';
insert into public.settings (key, value) values ('charm_daily_max', 10); -- 부적으로 하루에 얻는 코인 최대

create or replace function public.send_charm(p_friend uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public._me();
  amount integer := public._setting('charm_coins');
  daily integer := public._setting('charm_daily_max');
  got integer;
  give integer;
  cid bigint;
begin
  if not private.are_friends(uid, p_friend) then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
  -- 받는 사람 지갑을 잠가서 동시에 여러 부적이 와도 하루 한도를 넘지 않게
  perform 1 from public.wallets where user_id = p_friend for update;
  if exists (select 1 from public.charms where sender = uid and receiver = p_friend and day = public._today()) then
    return jsonb_build_object('ok', false, 'reason', 'done');
  end if;
  select coalesce(sum(coins), 0) into got from public.charms where receiver = p_friend and day = public._today();
  give := greatest(0, least(amount, daily - got));
  insert into public.charms (sender, receiver, day, coins) values (uid, p_friend, public._today(), give)
  on conflict (sender, receiver, day) do nothing returning id into cid;
  if cid is null then return jsonb_build_object('ok', false, 'reason', 'done'); end if;
  if give > 0 then update public.wallets set coins = coins + give where user_id = p_friend; end if;
  return jsonb_build_object('ok', true);
end $$;
