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
