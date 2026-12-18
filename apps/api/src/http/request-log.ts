import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Request, RequestHandler, Response } from 'express';
import { pinoHttp } from 'pino-http';
import type { Logger } from '../logger.ts';

/** Uma linha por requisição: quem, o quê, resultado e tempo. Sem cabeçalhos nem corpo. */
export function createRequestLog(logger: Logger, ignoredUrl: string): RequestHandler {
  // `originalUrl`, porque o Express encurta `url` dentro de cada roteador.
  const describe = (req: IncomingMessage, res: ServerResponse) =>
    `${req.method} ${(req as Request).originalUrl} ${res.statusCode}`;
  return pinoHttp({
    logger,
    autoLogging: { ignore: (req) => req.url === ignoredUrl },
    serializers: {
      req: ({ id, method, url }: { id: unknown; method: string; url: string }) => ({
        id,
        method,
        url,
      }),
      res: ({ statusCode }: { statusCode: number }) => ({ statusCode }),
    },
    customSuccessMessage: describe,
    customErrorMessage: describe,
    customProps: (_req, res) => ({ userId: (res as Response).locals?.['user']?.id }),
  });
}
