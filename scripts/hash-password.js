// Prints a salted scrypt hash to paste into the "passwordHash" field of data/users.json.
// Usage: npm run hash-password   (you will be asked for the password)
import { createInterface } from 'node:readline/promises';
import { hashPassword } from '../lib/password.js';

const prompt = createInterface({ input: process.stdin, output: process.stdout });
const password = await prompt.question('New password: ');
prompt.close();

if (password.length < 8) {
  console.error('Use at least 8 characters.');
  process.exit(1);
}

console.log(await hashPassword(password));
