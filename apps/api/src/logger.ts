import { pino, stdSerializers } from 'pino';
import type { DestinationStream, Logger } from 'pino';
import type { Env } from './env.ts';

export type { Logger };

/**
 * O erro de consulta do Drizzle leva os parâmetros na mensagem: e-mail, hash de senha, texto do termo.
 * Daqui só sai o texto da consulta e o erro original do banco.
 */
function isQueryError(error: unknown): error is Error & { query: string } {
  return error instanceof Error && 'query' in error && 'params' in error;
}

function safeMessage(error: Error): string {
  if (!isQueryError(error)) return error.message;
  return error.cause instanceof Error ? error.cause.message : 'Falha na consulta ao banco';
}

function serializeError(error: unknown): unknown {
  if (!(error instanceof Error)) return error;
  if (!isQueryError(error)) return stdSerializers.err(error);
  const { cause } = error;
  return {
    type: 'DatabaseError',
    message: safeMessage(error),
    code: cause instanceof Error && 'code' in cause ? cause.code : undefined,
    query: error.query,
  };
}

function errorIn(value: unknown): Error | undefined {
  if (value instanceof Error) return value;
  if (typeof value === 'object' && value && 'err' in value && value.err instanceof Error) {
    return value.err;
  }
  return undefined;
}

export function createLogger(env: Env, destination?: DestinationStream): Logger {
  return pino(
    {
      level: env.LOG_LEVEL,
      serializers: { err: serializeError },
      hooks: {
        // Sem mensagem explícita, o pino copia a do erro. Aqui ela passa pelo mesmo filtro.
        logMethod(args, method) {
          const error = args.length === 1 ? errorIn(args[0]) : undefined;
          if (error) method.call(this, args[0], safeMessage(error));
          else method.apply(this, args);
        },
      },
      // Senhas e tokens nunca chegam ao registro, mesmo se alguém logar a requisição inteira.
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'res.headers["set-cookie"]',
          '*.password',
          '*.token',
          '*.accessToken',
        ],
        censor: '[oculto]',
      },
    },
    destination,
  );
}
