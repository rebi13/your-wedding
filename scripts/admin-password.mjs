// 관리자 페이지용 환경 변수를 만든다. 터미널 앱에서 직접 실행한다: node scripts/admin-password.mjs
// 출력된 두 줄을 Vercel 환경 변수(로컬에서 쓰면 .env)에 넣는다. lib/adminAuth.ts와 같은 형식이다.
import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';

const readHidden = (prompt) =>
  new Promise((resolve) => {
    const { stdin, stderr } = process;
    let value = '';
    stderr.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === '\r' || char === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off('data', onData);
          stderr.write('\n');
          resolve(value);
          return;
        }
        if (char === '\u0003') {
          stderr.write('\n');
          process.exit(130);
        }
        if (char === '\u007f' || char === '\b') {
          value = value.slice(0, -1);
        } else {
          value += char;
        }
      }
    };
    stdin.on('data', onData);
  });

if (!process.stdin.isTTY) {
  console.error('키보드 입력을 받을 수 없는 환경입니다. 터미널 앱에서 직접 실행해 주세요.');
  process.exit(1);
}

const password = await readHidden('관리자 비밀번호(12자 이상, 화면에 표시되지 않음): ');
if (password.length < 12) {
  console.error('비밀번호가 너무 짧습니다.');
  process.exit(1);
}
if ((await readHidden('한 번 더 입력: ')) !== password) {
  console.error('두 비밀번호가 다릅니다.');
  process.exit(1);
}

const salt = randomBytes(16);
const hash = await promisify(scrypt)(password, salt, 64);
console.log(
  `ADMIN_PASSWORD_HASH=scrypt:${salt.toString('base64url')}:${hash.toString('base64url')}`
);
console.log(`ADMIN_SESSION_SECRET=${randomBytes(32).toString('base64url')}`);
