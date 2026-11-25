#!/usr/bin/env node
/**
 * Prints a password hash for OWNER_PASSWORD_HASH.
 *   npm run hash-password
 * Type the password when asked (it is not echoed). Paste the printed line into
 * .env.local (local) and into Vercel's environment variables (production).
 * Same format as src/lib/auth/password.ts: scrypt:<salt>:<hash>.
 */
import { randomBytes, scryptSync } from "node:crypto";
import readline from "node:readline";

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const password = process.argv[2] ?? (await ask("New admin password: "));
if (!password || password.length < 12) {
  console.error("Use at least 12 characters.");
  process.exit(1);
}
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64);
console.log(`OWNER_PASSWORD_HASH=scrypt:${salt.toString("hex")}:${hash.toString("hex")}`);
