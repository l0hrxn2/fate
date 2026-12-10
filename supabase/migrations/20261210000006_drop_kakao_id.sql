-- 로그인 방법이 여러 개(카카오·구글)라서, 어느 계정으로 들어왔는지는 Supabase 로그인 기록(auth.identities)에 맡겨요.
alter table public.profiles drop column kakao_id;
