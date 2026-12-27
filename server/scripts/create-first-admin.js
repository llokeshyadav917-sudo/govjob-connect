import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../src/shared/database.js';
import { User } from '../src/modules/users/user.model.js';
import { createFirstAdmin, normalizeBootstrapEmail } from '../src/modules/auth/first-admin.service.js';

dotenv.config({
  path: fileURLToPath(new URL('../.env', import.meta.url))
});

function promptPassword(prompt) {
  if (!input.isTTY) {
    throw new Error('The bootstrap must be run interactively in a terminal.');
  }

  return new Promise((resolve, reject) => {
    output.write(prompt);
    const originalRawMode = input.isRaw === true;
    input.setRawMode(true);
    input.resume();
    input.setEncoding('utf8');
    let password = '';

    const cleanup = () => {
      input.setRawMode(originalRawMode);
      input.pause();
      input.removeListener('data', onData);
      output.write('\n');
    };

    const onData = (character) => {
      if (character === '\r' || character === '\n') {
        cleanup();
        resolve(password);
        return;
      }
      if (character === '\u0003') {
        cleanup();
        reject(new Error('Bootstrap cancelled.'));
        return;
      }
      if (character === '\u007f' || character === '\b') {
        password = password.slice(0, -1);
        return;
      }
      if (character >= ' ' && character !== '\u007f') password += character;
    };

    input.on('data', onData);
  });
}

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured.');
  }

  const rl = readline.createInterface({ input, output });
  let email;
  let password;
  try {
    email = await rl.question('Administrator email: ');
    email = normalizeBootstrapEmail(email);
  } finally {
    rl.close();
  }

  password = await promptPassword('Administrator password: ');

  await connectDatabase(process.env.MONGODB_URI);
  try {
    await User.init();
    const admin = await createFirstAdmin({ email, password });
    output.write(`First administrator created for ${admin.email}. Role: ${admin.role}\n`);
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  output.write(`Unable to create the first administrator: ${error.message}\n`);
  process.exitCode = 1;
});
