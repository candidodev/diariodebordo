import { and, asc, desc, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { ProjectRole } from '@diario/shared';
import type { Queryable } from '../../db/client.ts';
import { projectMembers, projects, users } from '../../db/schema.ts';

const membership = (projectId: string, userId: string) =>
  and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId));

export function listMembers(db: Queryable, projectId: string) {
  return db
    .select({
      userId: projectMembers.userId,
      name: users.name,
      email: users.email,
      institution: users.institution,
      role: projectMembers.role,
      status: projectMembers.status,
      invitedAt: projectMembers.invitedAt,
      joinedAt: projectMembers.joinedAt,
    })
    .from(projectMembers)
    .innerJoin(users, eq(users.id, projectMembers.userId))
    .where(eq(projectMembers.projectId, projectId))
    .orderBy(asc(projectMembers.invitedAt), asc(users.name));
}

export async function insertMember(db: Queryable, data: typeof projectMembers.$inferInsert) {
  await db.insert(projectMembers).values(data);
}

export async function updateRole(
  db: Queryable,
  projectId: string,
  userId: string,
  role: ProjectRole,
) {
  await db.update(projectMembers).set({ role }).where(membership(projectId, userId));
}

export async function deleteMember(db: Queryable, projectId: string, userId: string) {
  await db.delete(projectMembers).where(membership(projectId, userId));
}

const inviters = alias(users, 'inviters');

export function listInvitations(db: Queryable, userId: string) {
  return db
    .select({
      projectId: projects.id,
      projectTitle: projects.title,
      projectCode: projects.code,
      role: projectMembers.role,
      invitedBy: inviters.name,
      invitedAt: projectMembers.invitedAt,
    })
    .from(projectMembers)
    .innerJoin(projects, eq(projects.id, projectMembers.projectId))
    .leftJoin(inviters, eq(inviters.id, projectMembers.invitedBy))
    .where(and(eq(projectMembers.userId, userId), eq(projectMembers.status, 'pending')))
    .orderBy(desc(projectMembers.invitedAt));
}

/** As duas respostas a um convite só valem enquanto ele está pendente. Devolvem o papel, ou nada. */
export async function acceptInvitation(db: Queryable, projectId: string, userId: string) {
  const [row] = await db
    .update(projectMembers)
    .set({ status: 'active', joinedAt: new Date() })
    .where(and(membership(projectId, userId), eq(projectMembers.status, 'pending')))
    .returning({ role: projectMembers.role });
  return row?.role;
}

export async function declineInvitation(db: Queryable, projectId: string, userId: string) {
  const [row] = await db
    .delete(projectMembers)
    .where(and(membership(projectId, userId), eq(projectMembers.status, 'pending')))
    .returning({ role: projectMembers.role });
  return row?.role;
}
