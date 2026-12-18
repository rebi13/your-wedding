import { Database } from '@/types/supabase';

export type AccessLogReportRow = Database['public']['Views']['AccessLogReport']['Row'];

export const REPORT_DAYS = [1, 7, 30, 90] as const;
export type ReportDays = (typeof REPORT_DAYS)[number];

export const toReportDays = (value: unknown): ReportDays => {
  const days = Number(value);
  return REPORT_DAYS.find((option) => option === days) ?? 7;
};

// 원인 조사와 관계없는 것으로 확인된 접근.
// Vercel 배포 직후 화면 캡처로 추정되는 새너제이 HeadlessChrome과 개발 중 테스트 요청이다.
export const getKnownSource = (row: AccessLogReportRow) => {
  const userAgent = row.user_agent ?? '';
  if (userAgent.startsWith('access-log-test')) {
    return '테스트 요청';
  }
  if (userAgent.includes('HeadlessChrome') && row.city === 'San Jose') {
    return 'Vercel 배포 캡처(추정)';
  }
  return null;
};

export type RepeatVisitor = {
  ip: string;
  userAgent: string;
  visits: number;
  avgGapHours: number;
  gapStddevHours: number | null;
  lastVisitKst: string;
};

const round2 = (value: number) => Math.round(value * 100) / 100;

// 같은 IP·브라우저의 방문 간격. 표준편차가 작으면 예약된 자동 접근일 가능성이 크다.
// access_log_queries.sql 4번 쿼리와 같은 계산이다(stddev는 표본 표준편차).
export const findRepeatVisitors = (rows: AccessLogReportRow[], minVisits = 3): RepeatVisitor[] => {
  const groups = new Map<string, AccessLogReportRow[]>();
  rows.forEach((row) => {
    if (!row.ip || !row.created_at) {
      return;
    }
    const key = `${row.ip}\n${row.user_agent ?? ''}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  });

  return Array.from(groups.values())
    .filter((group) => group.length >= minVisits)
    .map((group) => {
      const sorted = [...group].sort((a, b) => a.created_at!.localeCompare(b.created_at!));
      const times = sorted.map((row) => new Date(row.created_at!).getTime());
      const gaps = times.slice(1).map((time, i) => (time - times[i]) / 3_600_000);
      const avg = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
      const variance = gaps.reduce((sum, gap) => sum + (gap - avg) ** 2, 0) / (gaps.length - 1);
      const last = sorted[sorted.length - 1];
      return {
        ip: last.ip!,
        userAgent: last.user_agent ?? '',
        visits: sorted.length,
        avgGapHours: round2(avg),
        gapStddevHours: gaps.length > 1 ? round2(Math.sqrt(variance)) : null,
        lastVisitKst: last.visited_at_kst ?? '',
      };
    })
    .sort((a, b) => b.visits - a.visits);
};

const BOT_NAMES: [RegExp, string][] = [
  [/googlebot|google-|googleother/i, 'Google'],
  [/applebot/i, 'Apple'],
  [/facebookexternalhit|meta-external|meta-webindexer|facebookcatalog/i, 'Meta'],
  [/chatgpt|oai-searchbot|gptbot/i, 'OpenAI'],
  [/claudebot|claude-user|claude-searchbot/i, 'Anthropic'],
  [/perplexity/i, 'Perplexity'],
  [/bingbot|bingpreview/i, 'Bing'],
  [/yeti|naver/i, 'Naver'],
  [/daum/i, 'Daum'],
  [/kakaotalk-scrap/i, 'Kakao'],
  [/headless/i, 'HeadlessChrome'],
  [/^(curl|wget|python|axios|node|go-http|java\/|okhttp)/i, '스크립트'],
];

export const getBotName = (row: AccessLogReportRow) =>
  BOT_NAMES.find(([pattern]) => pattern.test(row.user_agent ?? ''))?.[1] ?? '기타';

// 청첩장이 실제로 쓰는 경로. 나머지는 있지도 않은 페이지를 찾아보는 요청이다.
const isInvitationPath = (path: string | null) =>
  path === '/' ||
  path === '/robots.txt' ||
  !!path?.startsWith('/images/') ||
  !!path?.startsWith('/favicon');

const HOUR_MS = 3_600_000;
// 평균 간격 대비 표준편차가 이 비율 이하이면 정해진 주기로 보는 것으로 판단한다.
const REGULAR_GAP_RATIO = 0.25;

export type AccessLogSummary = {
  total: number;
  humanVisits: number;
  lastHumanVisitKst: string | null;
  undecidedVisits: number;
  bots: { name: string; visits: number }[];
  regularVisitors: RepeatVisitor[];
  unknownPathRequests: number;
  unknownPathIps: number;
};

export const summarizeAccessLog = (
  rows: AccessLogReportRow[],
  myVisitorId: string | null
): AccessLogSummary => {
  const others = rows.filter((row) => myVisitorId === null || row.visitor_id !== myVisitorId);
  const humans = others.filter((row) => row.visitor_type === '사람 가능성 높음');
  const lastHuman = humans.reduce<AccessLogReportRow | null>(
    (last, row) => (!last || (row.created_at ?? '') > (last.created_at ?? '') ? row : last),
    null
  );

  const botCounts = new Map<string, number>();
  rows
    .filter((row) => row.visitor_type?.startsWith('봇'))
    .forEach((row) => {
      const name = getBotName(row);
      botCounts.set(name, (botCounts.get(name) ?? 0) + 1);
    });

  const unknownPaths = rows.filter((row) => !isInvitationPath(row.path));

  return {
    total: rows.length,
    humanVisits: humans.length,
    lastHumanVisitKst: lastHuman?.visited_at_kst ?? null,
    undecidedVisits: others.filter((row) => row.visitor_type === '조작 없음(판단 보류)').length,
    bots: Array.from(botCounts.entries())
      .map(([name, visits]) => ({ name, visits }))
      .sort((a, b) => b.visits - a.visits),
    regularVisitors: findRepeatVisitors(rows, 4).filter(
      (visitor) =>
        visitor.gapStddevHours !== null &&
        visitor.avgGapHours > 0 &&
        visitor.gapStddevHours / visitor.avgGapHours <= REGULAR_GAP_RATIO
    ),
    unknownPathRequests: unknownPaths.length,
    unknownPathIps: new Set(unknownPaths.map((row) => row.ip).filter(Boolean)).size,
  };
};

// 모든 접근이 DB에 기록되므로, 접근이 끊긴 가장 긴 시간이 곧 DB가 쉰 가장 긴 시간이다.
export const findQuietPeriods = (rows: AccessLogReportRow[], now = Date.now()) => {
  const times = rows
    .map((row) => (row.created_at ? new Date(row.created_at).getTime() : NaN))
    .filter((time) => !Number.isNaN(time))
    .sort((a, b) => a - b);
  if (times.length === 0) {
    return null;
  }
  const longestGap = times.slice(1).reduce((max, time, i) => Math.max(max, time - times[i]), 0);
  return {
    longestGapHours: round2(longestGap / HOUR_MS),
    sinceLastHours: round2((now - times[times.length - 1]) / HOUR_MS),
  };
};
