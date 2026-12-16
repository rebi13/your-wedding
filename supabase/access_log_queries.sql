-- 접근 로그 분석 쿼리. 필요한 것만 골라 실행한다.

-- 1. 최근 접근
select visited_at_kst, visitor_type, method, path, ip, country, city, referer, visible_seconds, sections, user_agent
from public."AccessLogReport" order by created_at desc limit 100;

-- 2. 유형별 접근 수
select visitor_type, count(*) as visits, count(distinct ip) as ips
from public."AccessLogReport" group by 1 order by 2 desc;

-- 3. 반복 방문하는 브라우저 (같은 사람인지)
select visitor_id, count(*) as visits, min(visited_at_kst) as first_visit, max(visited_at_kst) as last_visit,
  array_agg(distinct ip) as ips, array_agg(distinct city) as cities, max(user_agent) as user_agent
from public."AccessLogReport" group by 1 having count(*) > 1 order by 2 desc;

-- 4. 반복 접근하는 IP와 방문 간격. gap_stddev가 작으면 예약된 자동 접근일 가능성이 크다.
with gaps as (
  select ip, user_agent, created_at,
    extract(epoch from created_at - lag(created_at) over (partition by ip, user_agent order by created_at)) / 3600 as gap_hours
  from public."AccessLog"
)
select ip, user_agent, count(*) as visits, round(avg(gap_hours)::numeric, 2) as avg_gap_hours,
  round(stddev(gap_hours)::numeric, 2) as gap_stddev, max(created_at) as last_visit
from gaps group by 1, 2 having count(*) >= 3 order by visits desc;

-- 5. 시간대별 접근 (KST)
select extract(hour from visited_at_kst) as hour, visitor_type, count(*) as visits
from public."AccessLogReport" group by 1, 2 order by 1, 2;

-- 6. 유입 경로
select coalesce(referer, '(없음)') as referer, visitor_type, count(*) as visits
from public."AccessLogReport" group by 1, 2 order by 3 desc;

-- 7. 많이 본 구간
select s.key as section, count(*) as visits, sum(s.value::int) as total_seconds
from public."AccessLog", jsonb_each_text(sections) as s group by 1 order by 3 desc;
