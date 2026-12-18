import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number
) => Promise<Buffer>;

export const ADMIN_COOKIE = 'admin_session';
export const ADMIN_SESSION_SECONDS = 60 * 60 * 24 * 7;

const HASH_PREFIX = 'scrypt';
const KEY_LENGTH = 64;

const safeEqual = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

// .env의 변수 치환과 겹치지 않도록 `$` 없이 `scrypt:<salt>:<hash>` 형식으로 저장한다.
export const hashAdminPassword = async (password: string) => {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, KEY_LENGTH);
  return [HASH_PREFIX, salt.toString('base64url'), hash.toString('base64url')].join(':');
};

export const verifyAdminPassword = async (password: string, stored: string) => {
  const [prefix, salt, hash] = stored.split(':');
  if (prefix !== HASH_PREFIX || !salt || !hash) {
    return false;
  }
  const expected = Buffer.from(hash, 'base64url');
  const actual = await scryptAsync(password, Buffer.from(salt, 'base64url'), expected.length);
  return safeEqual(actual, expected);
};

const sign = (payload: string, secret: string) =>
  createHmac('sha256', secret).update(`admin:${payload}`).digest('base64url');

// 세션은 만료 시각에 서명만 붙인다. 서명 키를 바꾸면 모든 세션이 끊긴다.
export const createAdminSession = (secret: string, now = Date.now()) => {
  const expiresAt = String(Math.floor(now / 1000) + ADMIN_SESSION_SECONDS);
  return `${expiresAt}.${sign(expiresAt, secret)}`;
};

export const verifyAdminSession = (token: string | undefined, secret: string, now = Date.now()) => {
  const [expiresAt, signature] = token?.split('.') ?? [];
  if (!expiresAt || !signature || !/^\d+$/.test(expiresAt)) {
    return false;
  }
  if (Number(expiresAt) * 1000 <= now) {
    return false;
  }
  return safeEqual(Buffer.from(signature), Buffer.from(sign(expiresAt, secret)));
};

export type AdminConfig = { passwordHash: string; sessionSecret: string };

// 둘 중 하나라도 없으면 관리자 페이지를 열지 않는다.
export const getAdminConfig = (): AdminConfig | null => {
  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  if (!passwordHash || !sessionSecret || sessionSecret.length < 32) {
    return null;
  }
  return { passwordHash, sessionSecret };
};
