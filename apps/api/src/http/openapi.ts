import { OpenAPIRegistry, OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
import type { RouteConfig } from '@asteasolutions/zod-to-openapi';
import type { z } from 'zod';
import { errorSchema } from '@diario/shared';
import type { RouteGroup } from './route.ts';

const json = (schema: z.ZodType) => ({ 'application/json': { schema } });

/** `/projects/:projectId` → `/projects/{projectId}` */
const toOpenApiPath = (path: string) => path.replace(/:(\w+)/g, '{$1}').replace(/\/$/, '');

export function buildOpenApiDocument(groups: readonly RouteGroup[], apiBase: string) {
  const registry = new OpenAPIRegistry();
  const bearer = registry.registerComponent('securitySchemes', 'accessToken', {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
    description: 'O `accessToken` devolvido por `/auth/login`.',
  });

  for (const { tag, basePath, routes } of groups) {
    for (const route of routes) {
      const errors: Record<number, string> = {};
      if (route.body ?? route.params ?? route.query) errors[400] = 'Dados inválidos.';
      if (route.access !== 'public') errors[401] = 'Sem login, ou sessão vencida.';
      if (route.access === 'project') {
        errors[404] = 'O projeto não existe, ou você não faz parte dele.';
      }
      Object.assign(errors, route.errors);

      const responses: RouteConfig['responses'] = {
        [route.status]: {
          description: 'Sucesso.',
          ...(route.response && { content: json(route.response) }),
        },
      };
      for (const [status, description] of Object.entries(errors)) {
        responses[status] = { description, content: json(errorSchema) };
      }
      registry.registerPath({
        method: route.method,
        path: toOpenApiPath(`${apiBase}${basePath}${route.path}`),
        summary: route.summary,
        tags: [tag],
        ...(route.access !== 'public' && { security: [{ [bearer.name]: [] }] }),
        request: {
          ...(route.params && { params: route.params as z.ZodObject }),
          ...(route.query && { query: route.query as z.ZodObject }),
          ...(route.body && { body: { required: true, content: json(route.body) } }),
        },
        responses,
      });
    }
  }

  return new OpenApiGeneratorV3(registry.definitions).generateDocument({
    openapi: '3.0.3',
    info: {
      title: 'Diário de Bordo',
      version: '0.1.0',
      description:
        'API de registro e gestão de pesquisas científicas. Etapa 1: do cadastro ao projeto ativo.',
    },
  });
}
