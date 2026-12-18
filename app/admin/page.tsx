import { cookies } from 'next/headers';
import { AccessLogDashboard } from '@/components/Admin/AccessLogDashboard';
import { AdminLogin } from '@/components/Admin/AdminLogin';
import { fetchAccessLogReport, VISITOR_COOKIE } from '@/lib/accessLog';
import { toReportDays } from '@/lib/accessLogReport';
import { ADMIN_COOKIE, getAdminConfig, verifyAdminSession } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ days?: string; error?: string }> };

export default async function AdminPage({ searchParams }: Props) {
  const { days: daysParam, error } = await searchParams;
  const config = getAdminConfig();
  if (!config) {
    return <AdminLogin disabled />;
  }

  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_COOKIE)?.value, config.sessionSecret)) {
    return <AdminLogin failed={error === '1'} />;
  }

  const days = toReportDays(daysParam);
  const { rows, truncated } = await fetchAccessLogReport(days);
  return (
    <AccessLogDashboard
      rows={rows}
      days={days}
      truncated={truncated}
      // 청첩장을 연 적이 있는 기기면 이 쿠키로 자기 방문을 구분한다.
      myVisitorId={cookieStore.get(VISITOR_COOKIE)?.value ?? null}
      loadedAt={Date.now()}
    />
  );
}
