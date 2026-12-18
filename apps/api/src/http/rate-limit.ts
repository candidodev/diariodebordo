import type { Request, RequestHandler } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import type { ErrorBody } from '@diario/shared';

const MINUTE = 60_000;

function limiter(options: {
  windowMs: number;
  limit: number;
  key: (req: Request) => string;
  message: string;
  onlyFailures?: boolean;
}): RequestHandler {
  const body: ErrorBody = { error: { code: 'too_many_requests', message: options.message } };
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    keyGenerator: options.key,
    skipSuccessfulRequests: options.onlyFailures ?? false,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: body,
  });
}

const byIp = (req: Request) => ipKeyGenerator(req.ip ?? '');
const emailOf = (req: Request) => {
  const email: unknown = req.body?.email;
  return typeof email === 'string' ? email.trim().toLowerCase().slice(0, 150) : '';
};

export interface RateLimits {
  general: RequestHandler;
  login: RequestHandler;
  credentials: RequestHandler;
}

/**
 * Uma escola inteira costuma sair para a internet pelo mesmo IP. Por isso o limite apertado do login
 * conta erros por IP + e-mail: alguém errando a senha não tranca a turma toda.
 */
export function createRateLimits(): RateLimits {
  return {
    general: limiter({
      windowMs: MINUTE,
      limit: 600,
      key: byIp,
      message: 'Muitas requisições seguidas. Espere um minuto e tente de novo.',
    }),
    login: limiter({
      windowMs: 15 * MINUTE,
      limit: 10,
      key: (req) => `${byIp(req)}|${emailOf(req)}`,
      onlyFailures: true,
      message: 'Muitas tentativas com este e-mail. Espere 15 minutos ou redefina sua senha.',
    }),
    // Folgado de propósito: várias turmas podem criar conta na mesma tarde.
    credentials: limiter({
      windowMs: 60 * MINUTE,
      limit: 300,
      key: byIp,
      message: 'Muitos pedidos desta rede. Espere um pouco e tente de novo.',
    }),
  };
}

const pass: RequestHandler = (_req, _res, next) => {
  next();
};
export const noRateLimits: RateLimits = { general: pass, login: pass, credentials: pass };
