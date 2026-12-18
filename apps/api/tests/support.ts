import { randomUUID } from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, expect } from 'vitest';
import type { CharterVersion, Project, ProjectRole, SaveCharterInput } from '@diario/shared';
import { createApp } from '../src/app.ts';
import { connect } from '../src/db/client.ts';
import type { Connection } from '../src/db/client.ts';
import { loadEnv } from '../src/env.ts';
import { constraintOf } from '../src/http/error-handler.ts';
import { noRateLimits } from '../src/http/rate-limit.ts';
import type { RateLimits } from '../src/http/rate-limit.ts';
import { createLogger } from '../src/logger.ts';
import type { Mail } from '../src/mail/mailer.ts';

export const PASSWORD = 'uma senha boa';

export interface TestApp {
  app: Express;
  connection: Connection;
  outbox: Mail[];
}

/**
 * Sobe a API com um Postgres em memória só deste arquivo de testes.
 * Para usar o do Docker: TEST_DATABASE_URL=postgres://... npx vitest run --no-file-parallelism
 */
export function useTestApp(limits: () => RateLimits = () => noRateLimits): TestApp {
  const context = { outbox: [] as Mail[] } as TestApp;
  beforeAll(async () => {
    const env = loadEnv({
      NODE_ENV: 'test',
      DATABASE_URL: process.env['TEST_DATABASE_URL'] ?? 'pglite:memory',
      LOG_LEVEL: 'silent',
    });
    context.connection = await connect(env.DATABASE_URL);
    await context.connection.migrate();
    context.app = createApp({
      env,
      db: context.connection.db,
      logger: createLogger(env),
      mailer: { send: (mail) => context.outbox.push(mail) },
      limits: limits(),
    });
  });
  afterAll(() => context.connection.close());
  return context;
}

export interface Person {
  id: string;
  name: string;
  email: string;
  token: string;
}

export async function signUp({ app }: TestApp, name: string): Promise<Person> {
  const email = `${name.toLowerCase()}-${randomUUID().slice(0, 8)}@escola.com`;
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name, email, institution: 'Escola Técnica', password: PASSWORD })
    .expect(201);
  return { id: response.body.user.id, name, email, token: response.body.accessToken };
}

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

export function as({ app }: TestApp, person: Person) {
  const client = request(app);
  const call = (method: Method) => (path: string, body?: object) => {
    const pending = client[method](`/api${path}`).set('Authorization', `Bearer ${person.token}`);
    return body ? pending.send(body) : pending;
  };
  return {
    get: call('get'),
    post: call('post'),
    put: call('put'),
    patch: call('patch'),
    delete: call('delete'),
  };
}

export async function createProject(
  context: TestApp,
  owner: Person,
  role: ProjectRole = 'student_researcher',
): Promise<Project> {
  const response = await as(context, owner)
    .post('/projects', { title: 'Germinação de feijão', code: `P-${randomUUID()}`, role })
    .expect(201);
  return response.body;
}

export async function join(
  context: TestApp,
  project: Project,
  host: Person,
  guest: Person,
  role: ProjectRole,
): Promise<void> {
  await as(context, host)
    .post(`/projects/${project.id}/members`, { email: guest.email, role })
    .expect(201);
  await as(context, guest).post(`/invitations/${project.id}/accept`).expect(204);
}

/** Projeto com 1 estudante (quem criou) e 1 pessoa na orientação. */
export async function createTeam(context: TestApp, { active = false } = {}) {
  const student = await signUp(context, 'Ana');
  const advisor = await signUp(context, 'Caio');
  const project = await createProject(context, student);
  await join(context, project, student, advisor, 'advisor');
  if (active) {
    await as(context, advisor)
      .post(`/projects/${project.id}/status`, { status: 'active' })
      .expect(200);
  }
  return { student, advisor, project };
}

export const charterText = (changes: Partial<SaveCharterInput> = {}): SaveCharterInput => ({
  problemStatement: 'A salinidade do solo reduz a germinação do feijão?',
  generalObjective: 'Medir a germinação em cinco níveis de salinidade.',
  specificObjectives: ['Preparar as soluções', 'Contar as sementes germinadas por dia'],
  justification: '',
  hypotheses: 'A germinação cai conforme a salinidade sobe.',
  initialMethodology: '',
  startDate: '2026-03-02',
  expectedEndDate: '2026-11-30',
  changeReason: null,
  expectedRevision: null,
  ...changes,
});

export async function saveCharter(
  context: TestApp,
  person: Person,
  project: Project,
  changes: Partial<SaveCharterInput> = {},
): Promise<CharterVersion> {
  const response = await as(context, person).put(
    `/projects/${project.id}/charter/pending`,
    charterText(changes),
  );
  expect(response.status, JSON.stringify(response.body)).toBe(200);
  return response.body;
}

/** Confere que o banco recusou, e que foi pela regra esperada. */
export async function expectConstraint(operation: PromiseLike<unknown>, name: string) {
  const error = await Promise.resolve(operation).then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(constraintOf(error)).toBe(name);
}
