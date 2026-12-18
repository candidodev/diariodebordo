import { and, desc, eq, inArray } from 'drizzle-orm';
import type { ProjectStatus } from '@diario/shared';
import type { Queryable } from '../../db/client.ts';
import { projectCharters, projectMembers, projects } from '../../db/schema.ts';

const projectColumns = {
  id: projects.id,
  title: projects.title,
  code: projects.code,
  status: projects.status,
  createdBy: projects.createdBy,
  createdAt: projects.createdAt,
};

const activeMemberOf = (userId: string) =>
  and(eq(projectMembers.userId, userId), eq(projectMembers.status, 'active'));

/** O projeto e o papel da pessoa nele, se o vínculo estiver aceito. */
export async function findAccess(db: Queryable, projectId: string, userId: string) {
  const [row] = await db
    .select({ ...projectColumns, role: projectMembers.role })
    .from(projects)
    .innerJoin(projectMembers, eq(projectMembers.projectId, projects.id))
    .where(and(eq(projects.id, projectId), activeMemberOf(userId)));
  return row;
}

export function listForUser(db: Queryable, userId: string) {
  return db
    .select({ ...projectColumns, role: projectMembers.role })
    .from(projects)
    .innerJoin(projectMembers, eq(projectMembers.projectId, projects.id))
    .where(activeMemberOf(userId))
    .orderBy(desc(projects.updatedAt));
}

export async function findTeams(db: Queryable, projectIds: string[]) {
  if (projectIds.length === 0) return [];
  return db
    .select({
      projectId: projectMembers.projectId,
      userId: projectMembers.userId,
      role: projectMembers.role,
      status: projectMembers.status,
    })
    .from(projectMembers)
    .where(inArray(projectMembers.projectId, projectIds));
}

export async function findCharterMarks(db: Queryable, projectIds: string[]) {
  if (projectIds.length === 0) return [];
  return db
    .select({
      projectId: projectCharters.projectId,
      approvedAt: projectCharters.approvedAt,
      submittedAt: projectCharters.submittedAt,
    })
    .from(projectCharters)
    .where(inArray(projectCharters.projectId, projectIds));
}

export async function insertProject(db: Queryable, data: typeof projects.$inferInsert) {
  const [project] = await db.insert(projects).values(data).returning(projectColumns);
  if (!project) throw new Error('Projeto não gravado.');
  return project;
}

/**
 * Bloqueia a linha do projeto até o fim da transação e devolve o estado atual.
 * Quem muda equipe, termo ou estado passa por aqui, então essas mudanças acontecem uma de cada vez.
 */
export async function lockProjectStatus(db: Queryable, projectId: string): Promise<ProjectStatus> {
  const [project] = await db
    .select({ status: projects.status })
    .from(projects)
    .where(eq(projects.id, projectId))
    .for('update');
  if (!project) throw new Error('Projeto sumiu durante a operação.');
  return project.status;
}

export async function updateProject(
  db: Queryable,
  projectId: string,
  data: Partial<Pick<typeof projects.$inferInsert, 'title' | 'code' | 'status'>>,
) {
  const [project] = await db
    .update(projects)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(projects.id, projectId))
    .returning(projectColumns);
  if (!project) throw new Error('Projeto não encontrado para atualizar.');
  return project;
}
