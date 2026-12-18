import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import type { ProjectEventPage, ProjectStatus } from '@diario/shared';
import { projects } from '../src/db/schema.ts';
import {
  as,
  createProject,
  createTeam,
  expectConstraint,
  join,
  signUp,
  useTestApp,
} from './support.ts';

const context = useTestApp();

describe('RF02: criação de projeto', () => {
  it('nasce em rascunho, com quem criou já na equipe', async () => {
    const ana = await signUp(context, 'Ana');
    const code = `FEIJAO-${randomUUID().toUpperCase()}`;
    const response = await as(context, ana).post('/projects', {
      title: 'Germinação de feijão',
      code: ` ${code.toLowerCase()} `,
      role: 'student_researcher',
    });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      code,
      status: 'draft',
      charterState: 'none',
      team: { students: 1, advisors: 0 },
      viewer: { role: 'student_researcher', isCreator: true },
    });
    const list = await as(context, ana).get('/projects').expect(200);
    expect(list.body).toHaveLength(1);
  });

  it('recusa código repetido', async () => {
    const ana = await signUp(context, 'Ana');
    const body = { title: 'Projeto', code: `C-${randomUUID()}`, role: 'advisor' };
    await as(context, ana).post('/projects', body).expect(201);
    const response = await as(context, ana).post('/projects', body).expect(409);
    expect(response.body.error.fields.code).toContain('já está em uso');
  });
});

describe('RNF05: acesso só para quem é da equipe', () => {
  it('responde 404 para quem é de fora e para quem ainda não aceitou o convite', async () => {
    const ana = await signUp(context, 'Ana');
    const outsider = await signUp(context, 'Zeca');
    const project = await createProject(context, ana);
    const paths = ['', '/members', '/charter', '/events'].map((p) => `/projects/${project.id}${p}`);

    for (const path of paths) await as(context, outsider).get(path).expect(404);
    await as(context, ana)
      .post(`/projects/${project.id}/members`, { email: outsider.email, role: 'co_advisor' })
      .expect(201);
    for (const path of paths) await as(context, outsider).get(path).expect(404);
    for (const path of paths) await as(context, ana).get(path).expect(200);
  });

  it('não lista projetos de outras pessoas', async () => {
    await createProject(context, await signUp(context, 'Ana'));
    const outsider = await signUp(context, 'Zeca');
    const list = await as(context, outsider).get('/projects').expect(200);
    expect(list.body).toEqual([]);
  });
});

describe('RN01 e RF04: ciclo de vida', () => {
  it('só ativa com 1 estudante e 1 orientador de convite aceito', async () => {
    const caio = await signUp(context, 'Caio');
    const ana = await signUp(context, 'Ana');
    const project = await createProject(context, caio, 'advisor');
    const activate = () =>
      as(context, caio).post(`/projects/${project.id}/status`, { status: 'active' });

    const alone = await activate().expect(409);
    expect(alone.body.error.message).toContain('estudante pesquisador(a)');

    await as(context, caio)
      .post(`/projects/${project.id}/members`, { email: ana.email, role: 'student_researcher' })
      .expect(201);
    await activate().expect(409);

    await as(context, ana).post(`/invitations/${project.id}/accept`).expect(204);
    const done = await activate().expect(200);
    expect(done.body.status).toBe('active');
  });

  it('o próprio banco recusa a ativação sem equipe, mesmo por fora da API', async () => {
    const project = await createProject(context, await signUp(context, 'Ana'));
    await expectConstraint(
      context.connection.db
        .update(projects)
        .set({ status: 'active' })
        .where(eq(projects.id, project.id)),
      'project_team_minimum',
    );
    const [row] = await context.connection.db
      .select({ status: projects.status })
      .from(projects)
      .where(eq(projects.id, project.id));
    expect(row?.status).toBe('draft');
  });

  it('só a orientação muda o estado', async () => {
    const { student, project } = await createTeam(context);
    await as(context, student)
      .post(`/projects/${project.id}/status`, { status: 'active' })
      .expect(403);
  });

  it('segue as transições previstas e não volta para rascunho', async () => {
    const { advisor, project } = await createTeam(context, { active: true });
    const go = (status: ProjectStatus) =>
      as(context, advisor).post(`/projects/${project.id}/status`, { status });
    await go('draft').expect(409);
    await go('paused').expect(200);
    await go('active').expect(200);
    await go('completed').expect(200);
    await go('paused').expect(409);
    await go('archived').expect(200);
    await go('active').expect(200);
  });
});

describe('dados do projeto', () => {
  it('quem criou corrige o rascunho; depois, só a orientação', async () => {
    const { student, advisor, project } = await createTeam(context);
    const path = `/projects/${project.id}`;
    const edit = (title: string) => ({ title, code: project.code });
    const updated = await as(context, student).patch(path, edit('Novo título')).expect(200);
    expect(updated.body.title).toBe('Novo título');
    await as(context, advisor).post(`${path}/status`, { status: 'active' }).expect(200);
    await as(context, student).patch(path, edit('De novo')).expect(403);
    await as(context, advisor).patch(path, edit('Título da orientação')).expect(200);
  });
});

describe('RNF01: histórico', () => {
  it('registra autor e hora de cada mudança, da mais nova para a mais antiga', async () => {
    const { student, advisor, project } = await createTeam(context, { active: true });
    const response = await as(context, student).get(`/projects/${project.id}/events`).expect(200);
    const page: ProjectEventPage = response.body;
    expect(page.items.map(({ type, actor }) => [type, actor])).toEqual([
      ['project.status_changed', advisor.name],
      ['member.accepted', advisor.name],
      ['member.invited', student.name],
      ['project.created', student.name],
    ]);
    expect(page.items[0]?.details).toEqual({ from: 'draft', to: 'active' });
    expect(Date.parse(page.items[0]?.createdAt ?? '')).not.toBeNaN();
  });

  it('pagina históricos longos sem repetir nem pular', async () => {
    const ana = await signUp(context, 'Ana');
    const project = await createProject(context, ana);
    for (let i = 1; i <= 34; i++) {
      await as(context, ana)
        .patch(`/projects/${project.id}`, { title: `Título ${i}`, code: project.code })
        .expect(200);
    }
    const ids: number[] = [];
    let before: number | null = null;
    do {
      const query: string = before === null ? '' : `?before=${before}`;
      const response = await as(context, ana).get(`/projects/${project.id}/events${query}`);
      const page: ProjectEventPage = response.body;
      ids.push(...page.items.map((item) => item.id));
      before = page.nextBefore;
    } while (before !== null);
    expect(ids).toHaveLength(35);
    expect(new Set(ids).size).toBe(35);
  });
});

describe('coorientação', () => {
  it('participa do projeto, mas não conta como orientação na RN01', async () => {
    const ana = await signUp(context, 'Ana');
    const bia = await signUp(context, 'Bia');
    const project = await createProject(context, ana);
    await join(context, project, ana, bia, 'co_advisor');
    const response = await as(context, bia).get(`/projects/${project.id}`).expect(200);
    expect(response.body.team).toMatchObject({ advisors: 0, coAdvisors: 1 });
    await as(context, bia).post(`/projects/${project.id}/status`, { status: 'active' }).expect(403);
  });
});
