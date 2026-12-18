import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/supabase';

export type AccessLogInsert = Database['public']['Tables']['AccessLog']['Insert'];

export const VISITOR_COOKIE = 'visitor_id';
export const VISIT_COOKIE = 'visit_id';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string =>
  typeof value === 'string' && UUID_PATTERN.test(value);

// 서버와 브라우저 기록 중 어느 쪽이 먼저 도착해도 같은 행에 합쳐지도록 upsert한다.
// 로그 실패가 페이지 접근을 막지 않도록 예외를 던지지 않는다.
export const saveAccessLog = async (log: AccessLogInsert) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    return; // 키를 등록한 환경(운영)에서만 기록한다.
  }

  try {
    const supabase = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await supabase.from('AccessLog').upsert(log, { onConflict: 'visit_id' });
    if (error) {
      console.error('Error saving access log:', error.message);
    }
  } catch (error) {
    console.error('Error saving access log:', error);
  }
};

const REPORT_LIMIT = 5000;

// 관리자 페이지용. 최근 접근부터 가져온다.
export const fetchAccessLogReport = async (days: number) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error('SUPABASE_SECRET_KEY가 설정되지 않았습니다.');
  }

  const supabase = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('AccessLogReport')
    .select('*')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(REPORT_LIMIT);
  if (error) {
    throw new Error(`접근 로그를 불러오지 못했습니다: ${error.message}`);
  }
  return { rows: data, truncated: data.length === REPORT_LIMIT };
};
