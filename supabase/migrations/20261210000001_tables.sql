-- 1단계: 표 만들기
-- 회원 정보, 생년월일(따로 보관), 방, 지갑, 가진 아이템, 아이템 목록, 설정값, 친구 관계

-- ───────── 설정값: 보상·가격 숫자 (src/lib/wallet.ts 맨 위 표와 같아요) ─────────
create table public.settings (
  key text primary key,
  value integer not null
);

insert into public.settings (key, value) values
  ('start', 100),          -- 처음 시작 선물 (코인)
  ('check_in', 5),         -- 출석 (코인)
  ('fortune', 5),          -- 오늘의 운세 보상 (코인)
  ('streak_days', 7),      -- 연속 출석 며칠마다
  ('streak_gems', 9),      -- 연속 출석 보상 (보석)
  ('price_normal', 90),    -- 일반 아이템 (코인)
  ('price_special', 150),  -- 특별 아이템 (코인)
  ('price_gem', 20),       -- 기운 소품 (보석)
  ('friend_max', 100);     -- 친구 최대 수

-- ───────── 아이템 목록 (src/lib/decor.ts 의 ITEMS 와 같아요) ─────────
create table public.items (
  id text primary key,
  tab text not null check (tab in ('floor', 'wall', 'furniture', 'rug', 'wallDeco', 'prop')),
  tier text not null check (tier in ('free', 'normal', 'special', 'gem')),
  element text check (element in ('wood', 'fire', 'earth', 'metal', 'water'))
);

insert into public.items (id, tab, tier, element) values
  ('wood', 'floor', 'free', null), ('tatami', 'floor', 'normal', null), ('checker', 'floor', 'normal', null),
  ('stripe', 'wall', 'free', null), ('hanji', 'wall', 'normal', null), ('stars', 'wall', 'special', null),
  ('bookshelf', 'furniture', 'free', null), ('yakjang', 'furniture', 'special', null), ('teatable', 'furniture', 'special', null),
  ('round', 'rug', 'free', null), ('taeguk', 'rug', 'special', null), ('square', 'rug', 'normal', null),
  ('frame', 'wallDeco', 'free', null), ('scroll', 'wallDeco', 'special', null), ('calendar', 'wallDeco', 'normal', null),
  ('plant', 'prop', 'free', null),
  ('bamboo', 'prop', 'gem', 'wood'), ('orchid', 'prop', 'gem', 'wood'),
  ('candle', 'prop', 'gem', 'fire'), ('lantern', 'prop', 'gem', 'fire'),
  ('pottery', 'prop', 'gem', 'earth'), ('stones', 'prop', 'gem', 'earth'),
  ('bell', 'prop', 'gem', 'metal'), ('coins', 'prop', 'gem', 'metal'),
  ('fishbowl', 'prop', 'gem', 'water'), ('fountain', 'prop', 'gem', 'water');

-- ───────── 친구 코드: 헷갈리는 글자(0 O 1 I)를 뺀 8자리 ─────────
create function public.new_friend_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := '';
    for i in 1..8 loop
      code := code || substr(chars, 1 + floor(random() * length(chars))::int, 1);
    end loop;
    exit when not exists (select 1 from public.profiles p where p.friend_code = code);
  end loop;
  return code;
end $$;

-- ───────── 회원 정보: 친구에게 보이는 것 (이름, 성별, 캐릭터·궁합용 기운) ─────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 10),
  gender text not null check (gender in ('m', 'f')),
  -- 궁합·캐릭터용: 일간(0~9), 일지(0~11), 음양 분위기, 오행 개수. 생년월일 대신 이것만 친구에게 보여요
  day_stem smallint not null check (day_stem between 0 and 9),
  day_branch smallint not null check (day_branch between 0 and 11),
  mood text not null check (mood in ('yang', 'yin', 'balanced')),
  elements jsonb not null,
  friend_code text not null unique,
  -- 서비스를 옮길 때 같은 사람을 다시 알아보려고 저장해요 (로그인 단계에서 채워요)
  kakao_id text unique,
  started_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.profiles alter column friend_code set default public.new_friend_code();

-- ───────── 생년월일: 따로 보관. 본인만 보고, 공개를 켜면 친구는 날짜만 ─────────
create table public.births (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  calendar text not null check (calendar in ('solar', 'lunar')),
  year smallint not null check (year between 1900 and 2100),
  month smallint not null check (month between 1 and 12),
  day smallint not null check (day between 1 and 31),
  leap_month boolean not null default false,
  hour smallint check (hour between 0 and 23),
  minute smallint check (minute between 0 and 59),
  is_public boolean not null default false
);

-- ───────── 방: 꾸민 아이템 ─────────
create table public.rooms (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  decor jsonb not null,
  updated_at timestamptz not null default now()
);

-- ───────── 지갑: 서버 기능으로만 바뀌어요 ─────────
create table public.wallets (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  coins integer not null default 0 check (coins >= 0),
  gems integer not null default 0 check (gems >= 0),
  streak smallint not null default 0 check (streak >= 0),
  last_check_in date,
  fortune_day date
);

-- ───────── 가진 아이템 (기본 아이템은 적지 않아도 가진 걸로 봐요) ─────────
create table public.owned_items (
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_id text not null references public.items (id),
  acquired_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- ───────── 친구 관계: 신청(pending) → 수락(accepted) ─────────
create table public.friendships (
  id bigint generated always as identity primary key,
  requester uuid not null references public.profiles (id) on delete cascade,
  addressee uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (requester <> addressee)
);

-- 같은 두 사람 사이에는 관계가 하나만
create unique index friendships_pair on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index friendships_addressee on public.friendships (addressee);
create index owned_items_user on public.owned_items (user_id);
