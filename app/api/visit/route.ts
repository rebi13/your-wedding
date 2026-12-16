import { isUuid, saveAccessLog } from '@/lib/accessLog';

const MAX_BODY_LENGTH = 4000;
const MAX_SECONDS = 60 * 60 * 24;

const toText = (value: unknown) => (typeof value === 'string' ? value.slice(0, 100) : null);
const toInteger = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(Math.max(Math.round(value), 0), MAX_SECONDS)
    : null;

const toSections = (value: unknown) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value)
      .slice(0, 20)
      .map(([name, seconds]) => [name.slice(0, 50), toInteger(seconds) ?? 0])
  );
};

// 공개 주소라 누구나 호출할 수 있으므로 값의 형식과 크기를 제한한다.
export async function POST(req: Request) {
  const text = await req.text();
  if (text.length > MAX_BODY_LENGTH) {
    return new Response(null, { status: 413 });
  }

  let body: Record<string, unknown> | null;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!body || !isUuid(body.visitId)) {
    return new Response(null, { status: 400 });
  }

  await saveAccessLog({
    visit_id: body.visitId,
    client_seen_at: new Date().toISOString(),
    webdriver: body.webdriver === true,
    touch_points: toInteger(body.touchPoints),
    screen: toText(body.screen),
    language: toText(body.language),
    timezone: toText(body.timezone),
    interacted: body.interacted === true,
    visible_seconds: toInteger(body.visibleSeconds),
    sections: toSections(body.sections),
  });

  return new Response(null, { status: 204 });
}
