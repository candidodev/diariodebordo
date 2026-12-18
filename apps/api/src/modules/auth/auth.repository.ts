import { and, eq, isNull } from 'drizzle-orm';
import type { Queryable } from '../../db/client.ts';
import { passwordResetTokens, refreshTokens, users } from '../../db/schema.ts';

const publicUser = {
  id: users.id,
  name: users.name,
  email: users.email,
  institution: users.institution,
};

export async function findUser(db: Queryable, id: string) {
  const [user] = await db.select(publicUser).from(users).where(eq(users.id, id));
  return user;
}

export async function findUserByEmail(db: Queryable, email: string) {
  const [user] = await db.select(publicUser).from(users).where(eq(users.email, email));
  return user;
}

export async function findCredentials(db: Queryable, email: string) {
  const [user] = await db
    .select({ ...publicUser, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, email));
  return user;
}

export async function insertUser(db: Queryable, data: typeof users.$inferInsert) {
  const [user] = await db.insert(users).values(data).returning(publicUser);
  if (!user) throw new Error('Cadastro não gravado.');
  return user;
}

export async function updatePassword(db: Queryable, userId: string, passwordHash: string) {
  await db.update(users).set({ passwordHash }).where(eq(users.id, userId));
}

// -------------------------------------------------------------- sessões

export async function insertRefreshToken(db: Queryable, data: typeof refreshTokens.$inferInsert) {
  await db.insert(refreshTokens).values(data);
}

/** Bloqueia a linha: duas abas renovando juntas passam uma de cada vez. */
export async function lockRefreshToken(db: Queryable, tokenHash: string) {
  const [token] = await db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, tokenHash))
    .for('update');
  return token;
}

export async function markRotated(db: Queryable, id: string, at: Date) {
  await db.update(refreshTokens).set({ rotatedAt: at }).where(eq(refreshTokens.id, id));
}

export async function revokeFamily(db: Queryable, familyId: string) {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)));
}

export async function revokeAllSessions(db: Queryable, userId: string) {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
}

// -------------------------------------------------------------- redefinição de senha

export async function insertResetToken(
  db: Queryable,
  data: typeof passwordResetTokens.$inferInsert,
) {
  await db.insert(passwordResetTokens).values(data);
}

export async function lockResetToken(db: Queryable, tokenHash: string) {
  const [token] = await db
    .select()
    .from(passwordResetTokens)
    .where(eq(passwordResetTokens.tokenHash, tokenHash))
    .for('update');
  return token;
}

/** Um link usado, ou a senha trocada, invalida todos os outros links da mesma pessoa. */
export async function invalidateResetTokens(db: Queryable, userId: string) {
  await db
    .update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(passwordResetTokens.userId, userId), isNull(passwordResetTokens.usedAt)));
}
