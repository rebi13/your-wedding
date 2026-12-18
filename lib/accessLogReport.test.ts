import {
  AccessLogReportRow,
  findRepeatVisitors,
  getKnownSource,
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
