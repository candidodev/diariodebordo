import type { RequestHandler } from 'express';
import type { User } from '@diario/shared';
import type { AccessTokens } from '../modules/auth/tokens.ts';
import { unauthorized } from './errors.ts';

/** Confere o accessToken e confirma no banco que a conta ainda existe. */
export function createAuthenticate(
  accessTokens: AccessTokens,
  findUser: (id: string) => Promise<User | undefined>,
): RequestHandler {
  return async (req, res, next) => {
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
    const userId = scheme === 'Bearer' && token ? await accessTokens.verify(token) : null;
    const user = userId ? await findUser(userId) : undefined;
    if (!user) throw unauthorized();
    res.locals['user'] = user;
    next();
  };
}
