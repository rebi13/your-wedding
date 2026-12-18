import {
  AccessLogReportRow,
  findQuietPeriods,
  findRepeatVisitors,
  getBotName,
  getKnownSource,
  summarizeAccessLog,
  toReportDays,
} from './accessLogReport';

const row = (overrides: Partial<AccessLogReportRow>): AccessLogReportRow =>
  ({ ip: '1.1.1.1', user_agent: 'UA', city: null, ...overrides }) as AccessLogReportRow;

describe('findRepeatVisitors', () => {
  it('같은 IP·브라우저가 3회 이상이면 간격의 평균과 표본 표준편차를 낸다', () => {
    const rows = ['00:00', '02:00', '06:00'].map((time) =>
      row({ created_at: `2026-12-17T${time}:00Z`, visited_at_kst: `2026-12-17T${time}` })
    );
    expect(findRepeatVisitors(rows)).toEqual([
      {
        ip: '1.1.1.1',
        userAgent: 'UA',
        visits: 3,
        avgGapHours: 3,
        gapStddevHours: 1.41,
        lastVisitKst: '2026-12-17T06:00',
      },
    ]);
  });

  it('브라우저가 다르거나 2회 이하면 제외한다', () => {
    const rows = [
      row({ created_at: '2026-12-17T00:00:00Z' }),
      row({ created_at: '2026-12-17T01:00:00Z' }),
      row({ created_at: '2026-12-17T02:00:00Z', user_agent: 'other' }),
    ];
    expect(findRepeatVisitors(rows)).toEqual([]);
  });
});

describe('getKnownSource', () => {
  it('새너제이 HeadlessChrome과 테스트 요청만 구분한다', () => {
    expect(getKnownSource(row({ user_agent: 'HeadlessChrome/159', city: 'San Jose' }))).toBe(
      'Vercel 배포 캡처(추정)'
    );
    expect(getKnownSource(row({ user_agent: 'HeadlessChrome/159', city: 'Seoul' }))).toBeNull();
    expect(getKnownSource(row({ user_agent: 'access-log-test curl' }))).toBe('테스트 요청');
  });
});

describe('toReportDays', () => {
  it('허용한 기간만 받고 나머지는 7일로 본다', () => {
    expect(toReportDays('30')).toBe(30);
    expect(toReportDays('5')).toBe(7);
    expect(toReportDays(undefined)).toBe(7);
  });
});

describe('summarizeAccessLog', () => {
  const human = (time: string, visitorId: string) =>
    row({
      created_at: `2026-12-17T${time}:00Z`,
      visited_at_kst: `2026-12-17T${time}`,
      visitor_type: '사람 가능성 높음',
      visitor_id: visitorId,
      path: '/',
    });

  it('사람 방문은 이 기기를 빼고 세고, 마지막 방문을 고른다', () => {
    const summary = summarizeAccessLog(
      [human('01:00', 'other'), human('03:00', 'other'), human('05:00', 'me')],
      'me'
    );
    expect(summary.humanVisits).toBe(2);
    expect(summary.lastHumanVisitKst).toBe('2026-12-17T03:00');
  });

  it('봇은 이름별로 세고, 청첩장에 없는 경로 요청을 따로 센다', () => {
    const summary = summarizeAccessLog(
      [
        row({ visitor_type: '봇(자기 신고)', user_agent: 'Googlebot/2.1', path: '/robots.txt' }),
        row({ visitor_type: '봇(자기 신고)', user_agent: 'Googlebot/2.1', path: '/' }),
        row({ visitor_type: '봇(자기 신고)', user_agent: 'curl/8', path: '/wp-login.php' }),
        row({ visitor_type: 'JS 미실행(봇 가능성 높음)', ip: '2.2.2.2', path: '/about' }),
        row({ visitor_type: 'JS 미실행(봇 가능성 높음)', path: '/images/couple/foto1.jpeg' }),
      ],
      null
    );
    expect(summary.bots).toEqual([
      { name: 'Google', visits: 2 },
      { name: '스크립트', visits: 1 },
    ]);
    expect(summary.unknownPathRequests).toBe(2);
    expect(summary.unknownPathIps).toBe(2);
  });

  it('4회 이상이면서 간격이 일정한 접근만 주기적 접근으로 본다', () => {
    const at = (hours: number[], ip: string) =>
      hours.map((hour) =>
        row({ ip, created_at: new Date(Date.UTC(2026, 11, 17, hour)).toISOString() })
      );
    const summary = summarizeAccessLog(
      [...at([0, 6, 12, 18], '9.9.9.9'), ...at([0, 1, 9, 20], '8.8.8.8')],
      null
    );
    expect(summary.regularVisitors.map((visitor) => visitor.ip)).toEqual(['9.9.9.9']);
  });
});

describe('getBotName', () => {
  it('AI 서비스와 스크립트를 이름으로 구분하고 나머지는 기타로 둔다', () => {
    expect(getBotName(row({ user_agent: 'Mozilla/5.0; compatible; ChatGPT-User/1.0' }))).toBe(
      'OpenAI'
    );
    expect(getBotName(row({ user_agent: 'Python-urllib/3.11' }))).toBe('스크립트');
    expect(getBotName(row({ user_agent: 'Mozilla/5.0 (compatible; meta-webindexer/1.1)' }))).toBe(
      'Meta'
    );
    expect(getBotName(row({ user_agent: 'SomethingElse/1.0' }))).toBe('기타');
  });
});

describe('findQuietPeriods', () => {
  it('접근 사이 가장 긴 공백과 마지막 접근 이후 시간을 낸다', () => {
    const rows = ['00:00', '01:00', '07:00'].map((time) =>
      row({ created_at: `2026-12-17T${time}:00Z` })
    );
    expect(findQuietPeriods(rows, Date.UTC(2026, 11, 17, 9))).toEqual({
      longestGapHours: 6,
      sinceLastHours: 2,
    });
    expect(findQuietPeriods([])).toBeNull();
  });
});
