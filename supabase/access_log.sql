-- 접근 로그 테이블. Supabase SQL Editor에서 한 번 실행한다.
create table if not exists public."AccessLog" (
  visit_id uuid primary key,               -- 페이지 접근 1회
  visitor_id uuid,                         -- 같은 브라우저면 같은 값 (1년 쿠키)
  created_at timestamptz not null default now(),

  -- 서버(middleware)가 기록
  method text,
  path text,
  search text,
  ip text,
  country text,
  region text,
  city text,
  user_agent text,
  referer text,
  accept_language text,

  -- 브라우저가 기록. JS를 실행하지 않는 접근이면 client_seen_at이 null이다.
  client_seen_at timestamptz,
  webdriver boolean,
  touch_points integer,
  screen text,
  language text,
  timezone text,
  interacted boolean,                      -- 터치·클릭·스크롤·키 입력 여부
  visible_seconds integer,                 -- 화면이 실제로 보인 시간
  sections jsonb                           -- 구간별로 본 시간(초)
);

create index if not exists access_log_created_at_idx on public."AccessLog" (created_at);
create index if not exists access_log_visitor_id_idx on public."AccessLog" (visitor_id);

-- 정책 없이 RLS를 켜서 공개 키로는 읽기·쓰기를 모두 막는다.
alter table public."AccessLog" enable row level security;
revoke all on public."AccessLog" from anon, authenticated;
grant select, insert, update, delete on public."AccessLog" to service_role;

-- 분석용 뷰. 판정 규칙을 바꾸면 이미 쌓인 로그에도 적용된다.
create or replace view public."AccessLogReport" with (security_invoker = true) as
select
  created_at at time zone 'Asia/Seoul' as visited_at_kst,
  case
    when user_agent ~* '(bot|crawl|spider|slurp|scrap|preview|facebookexternalhit|monitor|uptime|headless|curl|wget|python|axios|node|go-http|java/|okhttp)'
      then '봇(자기 신고)'
    when webdriver then '봇(자동화 브라우저)'
    when client_seen_at is null then 'JS 미실행(봇 가능성 높음)'
    when interacted then '사람 가능성 높음'
    else '조작 없음(판단 보류)'
  end as visitor_type,
  l.*
from public."AccessLog" l;
revoke all on public."AccessLogReport" from anon, authenticated;

-- 90일이 지난 로그를 매일 새벽 4시(KST)에 삭제한다.
create extension if not exists pg_cron;
select cron.schedule(
  'access-log-cleanup',
  '0 19 * * *',
  $$ delete from public."AccessLog" where created_at < now() - interval '90 days' $$
);
