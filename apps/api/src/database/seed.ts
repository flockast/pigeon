import 'reflect-metadata';
import * as bcrypt from 'bcryptjs';
import { and, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { chatParticipants, chats, messages, schema, users } from './schema';

const url = process.env.DATABASE_URL ?? 'postgres://pigeon:pigeon@localhost:5432/pigeon';

async function main(): Promise<void> {
  const client = postgres(url, { max: 1 });
  const db = drizzle(client, { schema });

  const demo = [
    { username: 'alice', password: 'pigeon-demo-1' },
    { username: 'bob', password: 'pigeon-demo-2' },
  ];

  const ids: Record<string, string> = {};
  for (const item of demo) {
    let [user] = await db.select().from(users).where(eq(users.username, item.username)).limit(1);
    if (!user) {
      const passwordHash = await bcrypt.hash(item.password, 10);
      [user] = await db.insert(users).values({ username: item.username, passwordHash }).returning();
    }
    if (!user) throw new Error(`Не удалось создать пользователя ${item.username}`);
    ids[item.username] = user.id;
  }

  const aliceId = ids.alice;
  const bobId = ids.bob;
  if (!aliceId || !bobId) throw new Error('Демо-пользователи не созданы');

  const aliceChats = db
    .select({ chatId: chatParticipants.chatId })
    .from(chatParticipants)
    .where(eq(chatParticipants.userId, aliceId))
    .as('alice_chats');

  const [existing] = await db
    .selectDistinct({ chatId: chatParticipants.chatId })
    .from(chatParticipants)
    .innerJoin(aliceChats, eq(chatParticipants.chatId, aliceChats.chatId))
    .where(eq(chatParticipants.userId, bobId))
    .limit(1);

  let chatId = existing?.chatId;
  if (!chatId) {
    const [chat] = await db.insert(chats).values({}).returning();
    if (!chat) throw new Error('Не удалось создать демо-чат');
    chatId = chat.id;
    await db.insert(chatParticipants).values([
      { chatId: chat.id, userId: aliceId },
      { chatId: chat.id, userId: bobId },
    ]);
  }

  const samples = [
    { senderId: aliceId, body: 'Привет! Это **pigeon**?' },
    { senderId: bobId, body: 'Да. Птица прилетела.' },
  ];

  for (const sample of samples) {
    const [found] = await db
      .select({ id: messages.id })
      .from(messages)
      .where(and(eq(messages.chatId, chatId), eq(messages.senderId, sample.senderId), eq(messages.body, sample.body)))
      .limit(1);
    if (!found) {
      await db.insert(messages).values({ chatId, ...sample });
    }
  }

  await client.end();
  console.log('Демо-данные готовы: alice / bob, чат с двумя сообщениями');
}

main().catch((error: unknown) => {
  console.error('Ошибка seed:', error);
  process.exit(1);
});
