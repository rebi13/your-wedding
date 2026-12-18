import { NextFetchEvent, NextRequest, NextResponse } from 'next/server';
import { isUuid, saveAccessLog, VISIT_COOKIE, VISITOR_COOKIE } from '@/lib/accessLog';

const decodeCity = (city: string | null) => {
  try {
    return city && decodeURIComponent(city);
  } catch {
    return city;
  }
};

export function middleware(req: NextRequest, event: NextFetchEvent) {
  const res = NextResponse.next();

  // Server Action(POST)은 페이지 접근이 아니다. HEAD는 가동 감시 도구가 자주 쓰므로 남긴다.
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res;
  }

  const { headers, nextUrl } = req;
  // 관리자 페이지는 조사 대상이 아니다.
  if (nextUrl.pathname === '/admin' || nextUrl.pathname.startsWith('/admin/')) {
    return res;
  }
  const header = (name: string) => headers.get(name)?.slice(0, 1000) ?? null;

  const savedVisitorId = req.cookies.get(VISITOR_COOKIE)?.value;
  const visitorId = isUuid(savedVisitorId) ? savedVisitorId : crypto.randomUUID();
  const visitId = crypto.randomUUID();

  const cookieOptions = {
    path: '/',
    sameSite: 'lax',
    secure: nextUrl.protocol === 'https:',
  } as const;
  res.cookies.set(VISITOR_COOKIE, visitorId, {
    ...cookieOptions,
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
  });
  // VisitTracker가 읽어 같은 접근 기록에 이어 쓴다.
  res.cookies.set(VISIT_COOKIE, visitId, cookieOptions);

  event.waitUntil(
    saveAccessLog({
      visit_id: visitId,
      visitor_id: visitorId,
      method: req.method,
      path: nextUrl.pathname.slice(0, 1000),
      search: nextUrl.search.slice(0, 1000) || null,
      ip: header('x-vercel-forwarded-for') ?? header('x-forwarded-for'),
      country: header('x-vercel-ip-country'),
      region: header('x-vercel-ip-country-region'),
      city: decodeCity(header('x-vercel-ip-city')),
      user_agent: header('user-agent'),
      referer: header('referer'),
      accept_language: header('accept-language'),
    })
  );

  return res;
}

export const config = {
  matcher: [
    {
      source: '/((?!api/|_next/|assets/|favicon).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
