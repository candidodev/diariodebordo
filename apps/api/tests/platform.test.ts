import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { users } from '../src/db/schema.ts';
import { loadEnv } from '../src/env.ts';
import { createRateLimits } from '../src/http/rate-limit.ts';
import { createLogger } from '../src/logger.ts';
import { PASSWORD, signUp, useTestApp } from './support.ts';

const context = useTestApp(createRateLimits);

describe('documentação', () => {
  it('publica o OpenAPI 3.0 com todas as rotas da etapa 1', async () => {
    const response = await request(context.app).get('/api-docs.json').expect(200);
    expect(response.body.openapi).toMatch(/^3\.0/);
    const operations = Object.entries<object>(response.body.paths).flatMap(([path, methods]) =>
      Object.keys(methods).map((method) => `${method} ${path}`),
    );
    expect(operations.sort()).toEqual([
      'delete /api/projects/{projectId}/charter/pending',
      'delete /api/projects/{projectId}/members/{userId}',
      'get /api/auth/me',
      'get /api/invitations',
      'get /api/projects',
      'get /api/projects/{projectId}',
      'get /api/projects/{projectId}/charter',
      'get /api/projects/{projectId}/events',
      'get /api/projects/{projectId}/members',
      'patch /api/projects/{projectId}',
      'patch /api/projects/{projectId}/members/{userId}',
      'post /api/auth/forgot-password',
      'post /api/auth/login',
      'post /api/auth/logout',
      'post /api/auth/refresh',
      'post /api/auth/register',
      'post /api/auth/reset-password',
      'post /api/invitations/{projectId}/accept',
      'post /api/invitations/{projectId}/decline',
      'post /api/projects',
      'post /api/projects/{projectId}/charter/pending/approve',
      'post /api/projects/{projectId}/charter/pending/submit',
      'post /api/projects/{projectId}/members',
      'post /api/projects/{projectId}/status',
      'put /api/projects/{projectId}/charter/pending',
    ]);
    await request(context.app).get('/api-docs/').expect(200);
  });
});

describe('segurança da plataforma', () => {
  it('envia os cabeçalhos de proteção e só libera a origem do site', async () => {
    const response = await request(context.app)
      .get('/api/health')
      .set('Origin', 'https://outro-site.com')
      .expect(200);
    expect(response.headers).toHaveProperty('content-security-policy');
    expect(response.headers).not.toHaveProperty('x-powered-by');
    expect(response.headers['access-control-allow-origin']).not.toBe('https://outro-site.com');
  });

  it('trava quem erra a senha demais, sem travar o resto da rede', async () => {
    const target = await signUp(context, 'Ana');
    const colleague = await signUp(context, 'Bia');
    const login = (email: string, password: string) =>
      request(context.app).post('/api/auth/login').send({ email, password });
    for (let i = 0; i < 10; i++) await login(target.email, 'errada').expect(401);
    const blocked = await login(target.email, PASSWORD).expect(429);
    expect(blocked.body.error.code).toBe('too_many_requests');
    await login(colleague.email, PASSWORD).expect(200);
  });

  it('não grava hash de senha no registro quando o banco falha', async () => {
    let output = '';
    const env = loadEnv({ NODE_ENV: 'test', LOG_LEVEL: 'error' });
    const logger = createLogger(env, {
      write: (line) => {
        output += line;
      },
    });
    const email = `ana-${randomUUID()}@log.com`;
    const user = { name: 'Ana', email, passwordHash: 'HASH-SECRETO' };
    await context.connection.db.insert(users).values(user);
    await context.connection.db
      .insert(users)
      .values(user)
      .catch((error: unknown) => {
        logger.error({ err: error });
        logger.error(error);
        logger.error({ err: error }, 'Com mensagem');
      });
    expect(output.match(/DatabaseError/g)).toHaveLength(3);
    expect(output).toContain('users_email_unique');
    expect(output).not.toContain('HASH-SECRETO');
    expect(output).not.toContain(email);
  });

  it('responde erro legível para JSON quebrado e endereço desconhecido', async () => {
    const broken = await request(context.app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(broken.status).toBe(400);
    expect(broken.body.error.code).toBe('invalid_json');
    const unknown = await request(context.app).get('/api/nada').expect(404);
    expect(unknown.body.error.code).toBe('route_not_found');
  });
});

describe('configuração', () => {
  it('não sobe em produção sem segredo, SMTP, PostgreSQL e https', () => {
    expect(() => loadEnv({ NODE_ENV: 'production' })).toThrow(
      /JWT_SECRET[\s\S]*SMTP_URL[\s\S]*DATABASE_URL[\s\S]*APP_URL/,
    );
  });
});
