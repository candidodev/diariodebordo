import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import type { CharterVersion } from '@diario/shared';
import { projectCharters, projects } from '../src/db/schema.ts';
import {
  as,
  charterText,
  createProject,
  createTeam,
  expectConstraint,
  join,
  saveCharter,
  signUp,
  useTestApp,
} from './support.ts';

const context = useTestApp();
type Team = Awaited<ReturnType<typeof createTeam>>;

const pending = (project: { id: string }) => `/projects/${project.id}/charter/pending`;
const approve = ({ advisor, project }: Team, expectedRevision: number) =>
  as(context, advisor).post(`${pending(project)}/approve`, { expectedRevision });

async function approvedTeam(): Promise<Team> {
  const team = await createTeam(context, { active: true });
  const { revision } = await saveCharter(context, team.student, team.project);
  await approve(team, revision).expect(200);
  return team;
}

describe('RF05: registro do termo', () => {
  it('guarda todos os campos, com autoria e objetivos como lista (RNF01, RNF06)', async () => {
    const { student, project } = await createTeam(context);
    const version = await saveCharter(context, student, project);
    const { expectedRevision: _, ...text } = charterText();
    expect(version).toMatchObject({
      ...text,
      version: 1,
      revision: 1,
      createdBy: { id: student.id, name: student.name },
      submittedAt: null,
      approvedAt: null,
    });
  });

  it('deixa gravar pela metade, mas não enviar nem aprovar', async () => {
    const team = await createTeam(context);
    const { student, project } = team;
    const { revision } = await saveCharter(context, student, project, { generalObjective: '' });
    const submit = await as(context, student)
      .post(`${pending(project)}/submit`, { expectedRevision: revision })
      .expect(400);
    expect(submit.body.error.fields).toEqual({ generalObjective: 'Escreva o objetivo geral.' });
    await approve(team, revision).expect(400);
  });

  it('recusa término antes do início', async () => {
    const { student, project } = await createTeam(context);
    const response = await as(context, student)
      .put(pending(project), charterText({ expectedEndDate: '2026-01-01' }))
      .expect(400);
    expect(response.body.error.fields).toHaveProperty('expectedEndDate');
  });

  it('qualquer pessoa da equipe pode redigir (RN03)', async () => {
    const { student, project } = await createTeam(context);
    const bia = await signUp(context, 'Bia');
    await join(context, project, student, bia, 'co_advisor');
    await saveCharter(context, bia, project);
  });
});

describe('RN03: aprovação', () => {
  it('avisa a orientação no envio e a equipe na aprovação', async () => {
    const team = await createTeam(context);
    const { student, advisor, project } = team;
    const { revision } = await saveCharter(context, student, project);
    await as(context, student)
      .post(`${pending(project)}/submit`, { expectedRevision: revision })
      .expect(200);
    expect(context.outbox.at(-1)).toMatchObject({ to: advisor.email });

    const response = await approve(team, revision).expect(200);
    expect(response.body).toMatchObject({ version: 1, approvedBy: { id: advisor.id } });
    expect(context.outbox.at(-1)).toMatchObject({ to: student.email });
    const detail = await as(context, student).get(`/projects/${project.id}`).expect(200);
    expect(detail.body.charterState).toBe('approved');
  });

  it('estudante e coorientação não aprovam', async () => {
    const { student, project } = await createTeam(context);
    const bia = await signUp(context, 'Bia');
    await join(context, project, student, bia, 'co_advisor');
    const { revision } = await saveCharter(context, student, project);
    for (const person of [student, bia]) {
      await as(context, person)
        .post(`${pending(project)}/approve`, { expectedRevision: revision })
        .expect(403);
    }
  });

  it('não aprova um texto que mudou depois de lido', async () => {
    const team = await createTeam(context);
    const { student, project } = team;
    const read = await saveCharter(context, student, project);
    await saveCharter(context, student, project, {
      expectedRevision: read.revision,
      generalObjective: 'Outro objetivo, gravado enquanto a orientação lia.',
    });
    const response = await approve(team, read.revision).expect(409);
    expect(response.body.error.code).toBe('charter_changed');
    await approve(team, read.revision + 1).expect(200);
  });
});

describe('edição ao mesmo tempo', () => {
  it('não deixa uma gravação apagar a de outra pessoa', async () => {
    const { student, advisor, project } = await createTeam(context);
    const { revision } = await saveCharter(context, student, project);
    await saveCharter(context, advisor, project, { expectedRevision: revision });
    await as(context, student)
      .put(pending(project), charterText({ expectedRevision: revision }))
      .expect(409);
    await as(context, student).put(pending(project), charterText()).expect(409);
  });
});

describe('RF06: versões', () => {
  it('exige justificativa, cria a versão 2 e preserva a 1', async () => {
    const team = await approvedTeam();
    const { student, project } = team;
    const missing = await as(context, student)
      .put(pending(project), charterText({ generalObjective: 'Novo' }))
      .expect(400);
    expect(missing.body.error.fields).toHaveProperty('changeReason');

    const second = await saveCharter(context, student, project, {
      generalObjective: 'Novo objetivo',
      changeReason: 'O laboratório ficou sem NaCl.',
    });
    expect(second).toMatchObject({ version: 2, revision: 1 });
    await approve(team, second.revision).expect(200);

    const response = await as(context, student).get(`/projects/${project.id}/charter`).expect(200);
    const versions: CharterVersion[] = response.body;
    expect(versions.map((v) => v.version)).toEqual([2, 1]);
    expect(versions[1]?.generalObjective).toBe(charterText().generalObjective);
    expect(versions[0]?.changeReason).toBe('O laboratório ficou sem NaCl.');
  });

  it('o banco não deixa alterar nem apagar uma versão aprovada', async () => {
    const { project } = await approvedTeam();
    const { db } = context.connection;
    const first = and(eq(projectCharters.projectId, project.id), eq(projectCharters.version, 1));
    await expectConstraint(
      db.update(projectCharters).set({ generalObjective: 'Trocado' }).where(first),
      'approved_charter_immutable',
    );
    await expectConstraint(db.delete(projectCharters).where(first), 'approved_charter_immutable');
    // Apagar o projeto inteiro continua possível para quem administra o banco.
    await db.delete(projects).where(eq(projects.id, project.id));
    expect(await db.select().from(projectCharters).where(first)).toEqual([]);
  });

  it('permite desistir da revisão e guarda o motivo no histórico', async () => {
    const { student, project } = await approvedTeam();
    const bia = await signUp(context, 'Bia');
    const { revision } = await saveCharter(context, student, project, { changeReason: 'Teste' });
    await as(context, bia)
      .delete(`${pending(project)}?expectedRevision=${revision}`)
      .expect(404);
    await as(context, student)
      .delete(`${pending(project)}?expectedRevision=${revision}`)
      .expect(204);
    const events = await as(context, student).get(`/projects/${project.id}/events`).expect(200);
    expect(events.body.items[0]).toMatchObject({
      type: 'charter.discarded',
      details: { version: 2, changeReason: 'Teste' },
    });
    const detail = await as(context, student).get(`/projects/${project.id}`).expect(200);
    expect(detail.body.charterState).toBe('approved');
  });

  it('não descarta a primeira versão', async () => {
    const { student, project } = await createTeam(context);
    const { revision } = await saveCharter(context, student, project);
    await as(context, student)
      .delete(`${pending(project)}?expectedRevision=${revision}`)
      .expect(409);
  });

  it('projeto arquivado é só para consulta', async () => {
    const { student, advisor, project } = await approvedTeam();
    await as(context, advisor)
      .post(`/projects/${project.id}/status`, { status: 'archived' })
      .expect(200);
    await as(context, student)
      .put(pending(project), charterText({ changeReason: 'Tarde demais' }))
      .expect(409);
    await as(context, student).get(`/projects/${project.id}/charter`).expect(200);
  });
});

describe('projeto sem orientação', () => {
  it('pode redigir o termo enquanto espera alguém aceitar o convite', async () => {
    const ana = await signUp(context, 'Ana');
    await saveCharter(context, ana, await createProject(context, ana));
  });
});
