import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
function readHiddenPassword() {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || !process.stdin.setRawMode) {
      reject(new Error('Run this command in an interactive terminal so the password is not exposed in shell history.'));
      return;
    }
    let password = '';
    const input = process.stdin;
    process.stdout.write('Admin password (14+ characters): ');
    input.setRawMode(true);
    input.resume();
    input.on('data', (chunk) => {
      for (const char of chunk.toString('utf8')) {
        if (char === '\u0003') {
          input.setRawMode(false);
          process.stdout.write('\n');
          reject(new Error('Cancelled'));
          process.exitCode = 130;
          return;
        }
        if (char === '\r' || char === '\n') {
          input.setRawMode(false);
          input.pause();
          process.stdout.write('\n');
          resolve(password);
          return;
        }
        if (char === '\u007f' || char === '\b') password = password.slice(0, -1);
        else password += char;
      }
    });
  });
}

let password;
try {
  password = await readHiddenPassword();
} catch (error) {
  console.error(error.message);
  process.exit(2);
}
if (password.length < 14) {
  console.error('Password must contain at least 14 characters.');
  process.exit(2);
}

const salt = randomBytes(16);
const hash = await scrypt(password, salt, 64);
console.log(`scrypt$${salt.toString('hex')}$${Buffer.from(hash).toString('hex')}`);
