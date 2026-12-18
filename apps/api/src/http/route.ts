/**
 * Uma definição por rota: ela valida a entrada, filtra a saída e gera a documentação.
 * Assim o /api-docs nunca descreve algo diferente do que a API faz.
 */
import { Router } from 'express';
import type { Request, RequestHandler, Response } from 'express';
import type { z } from 'zod';
import type { User } from '@diario/shared';
import { AppError } from './errors.ts';
import type { ProjectAccess } from './project-access.ts';

/**
 * Quem pode chamar a rota.
 * `public`: qualquer pessoa. `user`: quem tem sessão. `project`: quem tem vínculo aceito no projeto.
 */
export type RouteAccess = 'public' | 'user' | 'project';

export interface RouteInput<Params, Query, Body> {
  params: Params;
  query: Query;
  body: Body;
  /** Quem fez a requisição. Não existe em rotas `public`. */
  user: User;
  /** Projeto e vínculo já conferidos. Só existe em rotas `project`. */
  access: ProjectAccess;
  req: Request;
  res: Response;
}

export interface RouteDefinition {
  method: 'get' | 'post' | 'put' | 'patch' | 'delete';
  path: string;
  summary: string;
  access: RouteAccess;
  params: z.ZodType | undefined;
  query: z.ZodType | undefined;
  body: z.ZodType | undefined;
  status: number;
  response: z.ZodType | undefined;
  errors: Record<number, string>;
  before: RequestHandler[];
  handler: RequestHandler;
}

interface RouteOptions<Params, Query, Body, Result> {
  method: RouteDefinition['method'];
  path: string;
  summary: string;
  access: RouteAccess;
  params?: z.ZodType<Params>;
  query?: z.ZodType<Query>;
  body?: z.ZodType<Body>;
  status?: number;
  /** Formato da resposta. Campos fora dele são descartados. Sem ele, a resposta é 204. */
  response?: z.ZodType<unknown, Result>;
  /** Erros próprios da rota, para a documentação. */
  errors?: Record<number, string>;
  before?: RequestHandler[];
  handler: (input: RouteInput<Params, Query, Body>) => Promise<Result>;
}

const FIELD_PROBLEM = 'Confira os campos destacados.';

function fromLocals<T>(res: Response, key: 'user' | 'access'): T {
  const value: T | undefined = res.locals[key];
  if (!value) throw new Error(`A rota usou "${key}" sem declarar o acesso correspondente.`);
  return value;
}

function parse<T>(schema: z.ZodType<T> | undefined, value: unknown, message: string): T {
  if (!schema) return undefined as T;
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    fields[issue.path.join('.')] ??= issue.message;
  }
  throw new AppError(400, 'validation', message, fields);
}

export function route<Params, Query, Body, Result>(
  options: RouteOptions<Params, Query, Body, Result>,
): RouteDefinition {
  const { params, query, body, response } = options;
  const status = options.status ?? (response ? 200 : 204);
  return {
    method: options.method,
    path: options.path,
    summary: options.summary,
    access: options.access,
    params,
    query,
    body,
    status,
    response,
    errors: options.errors ?? {},
    before: options.before ?? [],
    handler: async (req, res) => {
      const input: RouteInput<Params, Query, Body> = {
        params: parse(params, req.params, 'Endereço inválido.'),
        query: parse(query, req.query, 'Filtro inválido.'),
        body: parse(body, req.body ?? {}, FIELD_PROBLEM),
        get user() {
          return fromLocals<User>(res, 'user');
        },
        get access() {
          return fromLocals<ProjectAccess>(res, 'access');
        },
        req,
        res,
      };
      const result = await options.handler(input);
      if (response) res.status(status).json(response.parse(result));
      else res.status(status).end();
    },
  };
}

export interface RouteGroup {
  tag: string;
  basePath: string;
  routes: RouteDefinition[];
}

export function buildRouter(
  groups: readonly RouteGroup[],
  guards: { authenticate: RequestHandler; requireProject: RequestHandler },
): Router {
  const chains: Record<RouteAccess, RequestHandler[]> = {
    public: [],
    user: [guards.authenticate],
    project: [guards.authenticate, guards.requireProject],
  };
  const router = Router();
  for (const { basePath, routes } of groups) {
    for (const definition of routes) {
      const chain = chains[definition.access];
      router[definition.method](
        `${basePath}${definition.path}`,
        ...chain,
        ...definition.before,
        definition.handler,
      );
    }
  }
  return router;
}
