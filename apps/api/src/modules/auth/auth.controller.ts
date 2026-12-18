import type { CookieOptions, Response } from 'express';
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from '@diario/shared';
import type { RouteInput } from '../../http/route.ts';
import type { AuthService, IssuedSession } from './auth.service.ts';

const COOKIE = 'diario_sessao';

type WithBody<Body> = Pick<RouteInput<unknown, unknown, Body>, 'body' | 'res'>;
type WithCookie = Pick<RouteInput<unknown, unknown, unknown>, 'req' | 'res'>;

/** O refresh token só viaja neste cookie: o JavaScript da página não consegue lê-lo. */
export function createAuthController(
  service: AuthService,
  options: { cookiePath: string; secure: boolean },
) {
  const base: CookieOptions = {
    httpOnly: true,
    sameSite: 'strict',
    secure: options.secure,
    path: options.cookiePath,
  };

  function open(res: Response, { session, refreshToken, persistent, expiresAt }: IssuedSession) {
    // Sem `expires`, o cookie some quando o navegador fecha.
    res.cookie(COOKIE, refreshToken, { ...base, ...(persistent && { expires: expiresAt }) });
    return session;
  }

  const tokenFrom = ({ req }: WithCookie): string | undefined => {
    const value: unknown = req.cookies?.[COOKIE];
    return typeof value === 'string' ? value : undefined;
  };

  return {
    register: async ({ body, res }: WithBody<RegisterInput>) =>
      open(res, await service.register(body)),

    login: async ({ body, res }: WithBody<LoginInput>) => open(res, await service.login(body)),

    refresh: async (input: WithCookie) => open(input.res, await service.refresh(tokenFrom(input))),

    logout: async (input: WithCookie) => {
      await service.logout(tokenFrom(input));
      input.res.clearCookie(COOKIE, base);
    },

    forgotPassword: ({ body }: WithBody<ForgotPasswordInput>) => service.forgotPassword(body),

    resetPassword: async ({ body, res }: WithBody<ResetPasswordInput>) => {
      await service.resetPassword(body);
      res.clearCookie(COOKIE, base);
    },
  };
}

export type AuthController = ReturnType<typeof createAuthController>;
