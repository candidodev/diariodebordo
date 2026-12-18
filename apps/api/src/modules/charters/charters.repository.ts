import { and, desc, eq, isNull } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Queryable } from '../../db/client.ts';
import { projectCharters, projectMembers, users } from '../../db/schema.ts';

const creator = alias(users, 'creator');
const editor = alias(users, 'editor');
const approver = alias(users, 'approver');

/** Da versão mais nova para a mais antiga. */
export function listVersions(db: Queryable, projectId: string) {
  return db
    .select({
      version: projectCharters.version,
      revision: projectCharters.revision,
      problemStatement: projectCharters.problemStatement,
      generalObjective: projectCharters.generalObjective,
      specificObjectives: projectCharters.specificObjectives,
      justification: projectCharters.justification,
      hypotheses: projectCharters.hypotheses,
      initialMethodology: projectCharters.initialMethodology,
      startDate: projectCharters.startDate,
      expectedEndDate: projectCharters.expectedEndDate,
      changeReason: projectCharters.changeReason,
      createdAt: projectCharters.createdAt,
      updatedAt: projectCharters.updatedAt,
      submittedAt: projectCharters.submittedAt,
      approvedAt: projectCharters.approvedAt,
      createdBy: { id: creator.id, name: creator.name },
      updatedBy: { id: editor.id, name: editor.name },
      approvedBy: { id: approver.id, name: approver.name },
    })
    .from(projectCharters)
    .innerJoin(creator, eq(creator.id, projectCharters.createdBy))
    .innerJoin(editor, eq(editor.id, projectCharters.updatedBy))
    .leftJoin(approver, eq(approver.id, projectCharters.approvedBy))
    .where(eq(projectCharters.projectId, projectId))
    .orderBy(desc(projectCharters.version));
}

export type VersionRow = Awaited<ReturnType<typeof listVersions>>[number];

export async function insertVersion(db: Queryable, data: typeof projectCharters.$inferInsert) {
  await db.insert(projectCharters).values(data);
}

/** Só existe uma versão sem aprovação por projeto (índice `project_charters_one_pending`). */
const pendingOf = (projectId: string) =>
  and(eq(projectCharters.projectId, projectId), isNull(projectCharters.approvedBy));

export async function updatePending(
  db: Queryable,
  projectId: string,
  data: Partial<typeof projectCharters.$inferInsert>,
) {
  await db.update(projectCharters).set(data).where(pendingOf(projectId));
}

export async function deletePending(db: Queryable, projectId: string) {
  await db.delete(projectCharters).where(pendingOf(projectId));
}

export function listActivePeople(db: Queryable, projectId: string) {
  return db
    .select({ id: users.id, name: users.name, email: users.email, role: projectMembers.role })
    .from(projectMembers)
    .innerJoin(users, eq(users.id, projectMembers.userId))
    .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.status, 'active')));
}
