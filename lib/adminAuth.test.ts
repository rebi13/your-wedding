import {
  ADMIN_SESSION_SECONDS,
  createAdminSession,
  hashAdminPassword,
  verifyAdminPassword,
  verifyAdminSession,
} from './adminAuth';

const SECRET = 'a'.repeat(32);

describe('관리자 비밀번호', () => {
  it('저장한 해시는 같은 비밀번호만 통과시킨다', async () => {
    const stored = await hashAdminPassword('correct horse battery');
    expect(stored).not.toContain('$');
    await expect(verifyAdminPassword('correct horse battery', stored)).resolves.toBe(true);
    await expect(verifyAdminPassword('wrong password', stored)).resolves.toBe(false);
  });

  it('형식이 다른 해시는 거부한다', async () => {
    await expect(verifyAdminPassword('x', '$2b$10$abc')).resolves.toBe(false);
    await expect(verifyAdminPassword('x', '')).resolves.toBe(false);
  });
});

describe('관리자 세션', () => {
  const now = Date.UTC(2026, 11, 17);

  it('발급한 세션은 만료 전까지 유효하다', () => {
    const token = createAdminSession(SECRET, now);
    expect(verifyAdminSession(token, SECRET, now)).toBe(true);
    expect(verifyAdminSession(token, SECRET, now + (ADMIN_SESSION_SECONDS - 1) * 1000)).toBe(true);
    expect(verifyAdminSession(token, SECRET, now + ADMIN_SESSION_SECONDS * 1000)).toBe(false);
  });

  it('다른 키로 서명했거나 만료 시각을 고친 세션은 거부한다', () => {
    const token = createAdminSession(SECRET, now);
    const [, signature] = token.split('.');
    expect(verifyAdminSession(token, 'b'.repeat(32), now)).toBe(false);
    expect(verifyAdminSession(`9999999999.${signature}`, SECRET, now)).toBe(false);
    expect(verifyAdminSession(undefined, SECRET, now)).toBe(false);
    expect(verifyAdminSession('garbage', SECRET, now)).toBe(false);
  });
});
