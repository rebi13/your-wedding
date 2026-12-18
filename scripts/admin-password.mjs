// 관리자 페이지용 환경 변수를 만든다. 사용법: node scripts/admin-password.mjs
// 출력된 두 줄을 .env와 Vercel 환경 변수에 넣는다. lib/adminAuth.ts와 같은 형식이다.
import { randomBytes, scrypt } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { promisify } from 'node:util';

const rl = createInterface({ input: process.stdin, output: process.stderr });
const password = await rl.question('관리자 비밀번호(12자 이상): ');
rl.close();

if (password.length < 12) {
  console.error('비밀번호가 너무 짧습니다.');
  process.exit(1);
}

const salt = randomBytes(16);
const hash = await promisify(scrypt)(password, salt, 64);
console.log(
  `ADMIN_PASSWORD_HASH=scrypt:${salt.toString('base64url')}:${hash.toString('base64url')}`
);
console.log(`ADMIN_SESSION_SECRET=${randomBytes(32).toString('base64url')}`);
