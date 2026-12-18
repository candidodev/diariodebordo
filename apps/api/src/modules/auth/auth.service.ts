import { randomUUID } from 'node:crypto';
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  Session,
  User,
} from '@diario/shared';
import type { Database, Queryable } from '../../db/client.ts';
import { AppError, invalidField, unauthorized } from '../../http/errors.ts';
import type { Mailer } from '../../mail/mailer.ts';
import * as repository from './auth.repository.ts';
import { hashPassword, verifyPassword } from './passwords.ts';
import { ACCESS_TOKEN_SECONDS, createOpaqueToken, hashOpaqueToken } from './tokens.ts';
import type { AccessTokens } from './tokens.ts';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
/** Sessão de navegador (computador da escola) e sessão que continua no aparelho da pessoa. */
const SESSION_LIFETIME = { browser: 12 * HOUR, device: 30 * DAY };
/**
 * Duas abas podem renovar com o mesmo token quase ao mesmo tempo. Dentro desta folga isso é normal;
 * depois dela, um token já trocado só reaparece se foi copiado, e a sessão inteira cai.
 */
const ROTATION_GRACE = 30 * 1000;
const RESET_LIFETIME = HOUR;

export interface IssuedSession {
  session: Session;
  refreshToken: string;
  persistent: boolean;
  expiresAt: Date;
}

export type AuthService = ReturnType<typeof createAuthService>;

export function createAuthService(deps: {
  db: Database;
  accessTokens: AccessTokens;
  mailer: Mailer;
  appUrl: string;
}) {
  const { db, accessTokens, mailer, appUrl } = deps;
  // Comparado quando o e-mail não existe, para a resposta demorar o mesmo e não revelar quem tem conta.
  const decoyHash = hashPassword(randomUUID());

  async function issueSession(
    queryable: Queryable,
    user: User,
    persistent: boolean,
    familyId: string = randomUUID(),
  ): Promise<IssuedSession> {
    const { token, hash } = createOpaqueToken();
    const lifetime = persistent ? SESSION_LIFETIME.device : SESSION_LIFETIME.browser;
    const expiresAt = new Date(Date.now() + lifetime);
    await repository.insertRefreshToken(queryable, {
      userId: user.id,
      familyId,
      tokenHash: hash,
      persistent,
      expiresAt,
    });
    const accessToken = await accessTokens.issue(user.id);
    return {
      session: { accessToken, expiresIn: ACCESS_TOKEN_SECONDS, user },
      refreshToken: token,
      persistent,
      expiresAt,
    };
  }

  return {
    async register(input: RegisterInput): Promise<IssuedSession> {
      if (await repository.findUserByEmail(db, input.email)) {
        throw invalidField(409, 'email_taken', 'email', 'Já existe uma conta com este e-mail.');
      }
      const { password, ...data } = input;
      const passwordHash = await hashPassword(password);
      return db.transaction(async (tx) => {
        const user = await repository.insertUser(tx, { ...data, passwordHash });
        return issueSession(tx, user, false);
      });
    },

    async login({ email, password, remember }: LoginInput): Promise<IssuedSession> {
      const credentials = await repository.findCredentials(db, email);
      const valid = await verifyPassword(password, credentials?.passwordHash ?? (await decoyHash));
      if (!credentials || !valid) {
        throw new AppError(401, 'invalid_credentials', 'E-mail ou senha incorretos.');
      }
      const { passwordHash: _, ...user } = credentials;
      return issueSession(db, user, remember);
    },

    async refresh(token: string | undefined): Promise<IssuedSession> {
      if (!token) throw unauthorized();
      const now = new Date();
      const issued = await db.transaction(async (tx) => {
        const current = await repository.lockRefreshToken(tx, hashOpaqueToken(token));
        if (!current || current.revokedAt || current.expiresAt <= now) return null;
        if (current.rotatedAt && now.getTime() - current.rotatedAt.getTime() > ROTATION_GRACE) {
          await repository.revokeFamily(tx, current.familyId);
          return null;
        }
        const user = await repository.findUser(tx, current.userId);
        if (!user) return null;
        if (!current.rotatedAt) await repository.markRotated(tx, current.id, now);
        return issueSession(tx, user, current.persistent, current.familyId);
      });
      // Fora da transação, para o encerramento da sessão copiada ser gravado antes do erro.
      if (!issued) throw unauthorized('Sua sessão terminou. Entre de novo.');
      return issued;
    },

    async logout(token: string | undefined): Promise<void> {
      if (!token) return;
      await db.transaction(async (tx) => {
        const current = await repository.lockRefreshToken(tx, hashOpaqueToken(token));
        if (current) await repository.revokeFamily(tx, current.familyId);
      });
    },

    /** A resposta é sempre a mesma, exista a conta ou não. */
    async forgotPassword({ email }: ForgotPasswordInput): Promise<void> {
      const user = await repository.findUserByEmail(db, email);
      if (!user) return;
      const { token, hash } = createOpaqueToken();
      await repository.insertResetToken(db, {
        userId: user.id,
        tokenHash: hash,
        expiresAt: new Date(Date.now() + RESET_LIFETIME),
      });
      mailer.send({
        to: user.email,
        subject: 'Criar uma nova senha',
        paragraphs: [
          `Olá, ${user.name}.`,
          'Recebemos um pedido para trocar a senha da sua conta. O link vale por 1 hora e funciona uma vez.',
          'Se não foi você, ignore este e-mail: sua senha continua a mesma.',
        ],
        // Depois do "#", o token não vai para registros de servidor nem para outros sites.
        action: { label: 'Criar nova senha', url: `${appUrl}/redefinir-senha#${token}` },
      });
    },

    async resetPassword({ token, password }: ResetPasswordInput): Promise<void> {
      const passwordHash = await hashPassword(password);
      await db.transaction(async (tx) => {
        const reset = await repository.lockResetToken(tx, hashOpaqueToken(token));
        if (!reset || reset.usedAt || reset.expiresAt <= new Date()) {
          throw new AppError(
            400,
            'invalid_reset_token',
            'Este link venceu ou já foi usado. Peça um novo.',
          );
        }
        await repository.updatePassword(tx, reset.userId, passwordHash);
        await repository.invalidateResetTokens(tx, reset.userId);
        await repository.revokeAllSessions(tx, reset.userId);
      });
    },

    findUser: (id: string) => repository.findUser(db, id),
  };
}
