import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { db } from '../src/prisma/db.js';

const read = createInterface({ input: stdin, output: stdout });

async function main() {
 try {
  const email = (await read.question('Email: ')).trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid email address.');
  }

  const usernameInput = (await read.question('Username (optional): ')).trim();
  const nameInput = (await read.question('Name (optional): ')).trim();

  const user = await db.orm.public.User.create({
    email,
    username: usernameInput || null,
    name: nameInput || null,
  });

  console.log(`Account created (id: ${user.id}, email: ${user.email}).`);
 } catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
 } finally {
   read.close();
   await db.close();
 }
}

void main();
