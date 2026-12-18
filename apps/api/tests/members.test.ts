import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import type { Member } from '@diario/shared';
import { projectMembers } from '../src/db/schema.ts';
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

describe('RF03: convites', () => {
  it('convida, avisa por e-mail e só inclui depois do aceite', async () => {
    const ana = await signUp(context, 'Ana');
    const caio = await signUp(context, 'Caio');
    const project = await createProject(context, ana);
    const response = await as(context, ana)
      .post(`/projects/${project.id}/members`, { email: caio.email.toUpperCase(), role: 'advisor' })
      .expect(201);
    expect(response.body).toContainEqual(
      expect.objectContaining({ userId: caio.id, status: 'pending', joinedAt: null }),
    );
    expect(context.outbox.at(-1)).toMatchObject({ to: caio.email });

    const invitations = await as(context, caio).get('/invitations').expect(200);
    expect(invitations.body).toEqual([
      expect.objectContaining({ projectId: project.id, role: 'advisor', invitedBy: ana.name }),
    ]);
    await as(context, caio).post(`/invitations/${project.id}/accept`).expect(204);
    await as(context, caio).post(`/invitations/${project.id}/accept`).expect(404);
    const detail = await as(context, caio).get(`/projects/${project.id}`).expect(200);
    expect(detail.body.team.advisors).toBe(1);
  });

  it('permite recusar e convidar de novo', async () => {
    const ana = await signUp(context, 'Ana');
    const caio = await signUp(context, 'Caio');
    const project = await createProject(context, ana);
    const invite = () =>
      as(context, ana).post(`/projects/${project.id}/members`, {
        email: caio.email,
        role: 'advisor',
      });
    await invite().expect(201);
    const repeated = await invite().expect(409);
    expect(repeated.body.error.fields.email).toContain('ainda não respondeu');
    await as(context, caio).post(`/invitations/${project.id}/decline`).expect(204);
    await invite().expect(201);
  });

  it('orienta o que fazer quando a pessoa não tem conta', async () => {
    const ana = await signUp(context, 'Ana');
    const project = await createProject(context, ana);
    const response = await as(context, ana)
      .post(`/projects/${project.id}/members`, { email: 'sem@conta.com', role: 'advisor' })
      .expect(404);
    expect(response.body.error.fields.email).toContain('criar a conta');
  });

  it('quem criou gerencia a equipe só no rascunho; a orientação, sempre', async () => {
    const { student, advisor, project } = await createTeam(context);
    const bia = await signUp(context, 'Bia');
    const davi = await signUp(context, 'Davi');
    const path = `/projects/${project.id}/members`;
    await as(context, student).post(path, { email: bia.email, role: 'co_advisor' }).expect(201);
    await as(context, advisor)
      .post(`/projects/${project.id}/status`, { status: 'active' })
      .expect(200);
    await as(context, student).post(path, { email: davi.email, role: 'co_advisor' }).expect(403);
    await as(context, advisor).post(path, { email: davi.email, role: 'co_advisor' }).expect(201);
  });

  it('estudante que não criou o projeto não gerencia a equipe', async () => {
    const { student, project } = await createTeam(context);
    const bia = await signUp(context, 'Bia');
    await join(context, project, student, bia, 'student_researcher');
    await as(context, bia).delete(`/projects/${project.id}/members/${student.id}`).expect(403);
  });
});

describe('RN02: ninguém deixa o projeto sem equipe mínima', () => {
  it('impede remover ou trocar o papel da única pessoa em cada função obrigatória', async () => {
    const { student, advisor, project } = await createTeam(context, { active: true });
    const member = (id: string) => `/projects/${project.id}/members/${id}`;
    const removal = await as(context, advisor).delete(member(student.id)).expect(409);
    expect(removal.body.error.message).toContain('ficaria sem estudante');
    await as(context, advisor).patch(member(advisor.id), { role: 'co_advisor' }).expect(409);

    const bia = await signUp(context, 'Bia');
    await join(context, project, advisor, bia, 'student_researcher');
    const after = await as(context, advisor).delete(member(student.id)).expect(200);
    const members: Member[] = after.body;
    expect(members.map((m) => m.userId).sort()).toEqual([advisor.id, bia.id].sort());
    await as(context, student).get(`/projects/${project.id}`).expect(404);
  });

  it('o próprio banco recusa, mesmo por fora da API', async () => {
    const { advisor, project } = await createTeam(context, { active: true });
    const row = and(
      eq(projectMembers.projectId, project.id),
      eq(projectMembers.userId, advisor.id),
    );
    const { db } = context.connection;
    await expectConstraint(db.delete(projectMembers).where(row), 'project_team_minimum');
    await expectConstraint(
      db.update(projectMembers).set({ role: 'co_advisor' }).where(row),
      'project_team_minimum',
    );
    expect(await context.connection.db.select().from(projectMembers).where(row)).toHaveLength(1);
  });

  it('ninguém remove a si mesmo', async () => {
    const { student, project } = await createTeam(context);
    await as(context, student).delete(`/projects/${project.id}/members/${student.id}`).expect(409);
  });

  it('cancela um convite pendente', async () => {
    const { student, project } = await createTeam(context);
    const bia = await signUp(context, 'Bia');
    await as(context, student)
      .post(`/projects/${project.id}/members`, { email: bia.email, role: 'co_advisor' })
      .expect(201);
    await as(context, student).delete(`/projects/${project.id}/members/${bia.id}`).expect(200);
    const invitations = await as(context, bia).get('/invitations').expect(200);
    expect(invitations.body).toEqual([]);
  });
});
