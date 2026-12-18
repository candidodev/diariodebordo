import {
  ROLE_LABELS,
  STATUS_LABELS,
  STATUS_TRANSITIONS,
  canChangeStatus,
  canManageTeam,
  charterState,
  missingRoles,
} from '@diario/shared';
import type {
  CreateProjectInput,
  EventQuery,
  ProjectStatus,
  TeamMember,
  UpdateProjectInput,
  User,
} from '@diario/shared';
import type { Database, Queryable } from '../../db/client.ts';
import { conflict, forbidden } from '../../http/errors.ts';
import type { ProjectAccess } from '../../http/project-access.ts';
import { listEvents, recordEvent } from '../events/events.repository.ts';
import { insertMember } from '../members/members.repository.ts';
import * as repository from './projects.repository.ts';

const EVENTS_PER_PAGE = 30;

type ProjectRow = ProjectAccess['project'];
type Viewer = ProjectAccess['viewer'];

export type ProjectsService = ReturnType<typeof createProjectsService>;

export function createProjectsService({ db }: { db: Database }) {
  /** Junta equipe e termo de vários projetos de uma vez, sem uma consulta por projeto. */
  async function present(queryable: Queryable, rows: { project: ProjectRow; viewer: Viewer }[]) {
    const ids = rows.map(({ project }) => project.id);
    const members = await repository.findTeams(queryable, ids);
    const charters = await repository.findCharterMarks(queryable, ids);
    return rows.map(({ project, viewer }) => {
      const team = members.filter((member) => member.projectId === project.id);
      const versions = charters.filter((charter) => charter.projectId === project.id);
      return {
        ...project,
        viewer,
        team: countTeam(team),
        charterState: charterState(
          versions.map(({ approvedAt, submittedAt }) => ({
            approved: approvedAt !== null,
            submitted: submittedAt !== null,
          })),
        ),
      };
    });
  }

  async function presentOne(queryable: Queryable, project: ProjectRow, viewer: Viewer) {
    const [view] = await present(queryable, [{ project, viewer }]);
    if (!view) throw new Error('Projeto sem apresentação.');
    return view;
  }

  return {
    create: (user: User, { title, code, role }: CreateProjectInput) =>
      db.transaction(async (tx) => {
        const project = await repository.insertProject(tx, { title, code, createdBy: user.id });
        await insertMember(tx, {
          projectId: project.id,
          userId: user.id,
          role,
          status: 'active',
          joinedAt: new Date(),
        });
        await recordEvent(tx, {
          projectId: project.id,
          actorId: user.id,
          type: 'project.created',
          details: { title, code, role },
        });
        return presentOne(tx, project, { role, isCreator: true });
      }),

    async list(user: User) {
      const rows = await repository.listForUser(db, user.id);
      return present(
        db,
        rows.map(({ role, ...project }) => ({
          project,
          viewer: { role, isCreator: project.createdBy === user.id },
        })),
      );
    },

    get: ({ project, viewer }: ProjectAccess) => presentOne(db, project, viewer),

    update: ({ project, user, viewer }: ProjectAccess, input: UpdateProjectInput) =>
      db.transaction(async (tx) => {
        const status = await repository.lockProjectStatus(tx, project.id);
        if (!canManageTeam(viewer, status)) {
          throw forbidden('Só quem orienta pode mudar os dados de um projeto em andamento.');
        }
        const changed = input.title !== project.title || input.code !== project.code;
        if (!changed) return presentOne(tx, project, viewer);
        const updated = await repository.updateProject(tx, project.id, input);
        await recordEvent(tx, {
          projectId: project.id,
          actorId: user.id,
          type: 'project.updated',
          details: { from: { title: project.title, code: project.code }, to: input },
        });
        return presentOne(tx, updated, viewer);
      }),

    changeStatus: ({ project, user, viewer }: ProjectAccess, next: ProjectStatus) =>
      db.transaction(async (tx) => {
        if (!canChangeStatus(viewer)) {
          throw forbidden('Só quem orienta pode mudar o estado do projeto.');
        }
        const current = await repository.lockProjectStatus(tx, project.id);
        if (!STATUS_TRANSITIONS[current].includes(next)) {
          throw conflict(
            'invalid_transition',
            `Um projeto em "${STATUS_LABELS[current]}" não pode passar para "${STATUS_LABELS[next]}".`,
          );
        }
        if (next !== 'archived') {
          assertMinimumTeam(await repository.findTeams(tx, [project.id]));
        }
        const updated = await repository.updateProject(tx, project.id, { status: next });
        await recordEvent(tx, {
          projectId: project.id,
          actorId: user.id,
          type: 'project.status_changed',
          details: { from: current, to: next },
        });
        return presentOne(tx, updated, viewer);
      }),

    async listEvents({ project }: ProjectAccess, { before }: EventQuery) {
      const rows = await listEvents(db, project.id, before, EVENTS_PER_PAGE + 1);
      const items = rows.slice(0, EVENTS_PER_PAGE);
      const last = items.at(-1);
      return { items, nextBefore: rows.length > EVENTS_PER_PAGE && last ? last.id : null };
    },
  };
}

function countTeam(team: readonly TeamMember[]) {
  const count = (role: TeamMember['role'], status: TeamMember['status']) =>
    team.filter((member) => member.role === role && member.status === status).length;
  return {
    students: count('student_researcher', 'active'),
    advisors: count('advisor', 'active'),
    coAdvisors: count('co_advisor', 'active'),
    pendingStudents: count('student_researcher', 'pending'),
    pendingAdvisors: count('advisor', 'pending'),
  };
}

/** RN01 */
function assertMinimumTeam(team: readonly TeamMember[]): void {
  const missing = missingRoles(team);
  if (missing.length === 0) return;
  const names = missing.map((role) => ROLE_LABELS[role].long.toLowerCase()).join(' e ');
  throw conflict('team_minimum', `Antes disso, o projeto precisa de ${names} com convite aceito.`);
}
