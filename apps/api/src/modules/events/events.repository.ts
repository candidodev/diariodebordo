import { and, desc, eq, lt } from 'drizzle-orm';
import type { ProjectEventType } from '@diario/shared';
import type { Queryable } from '../../db/client.ts';
import { projectEvents, users } from '../../db/schema.ts';

export interface NewEvent {
  projectId: string;
  actorId: string;
  type: ProjectEventType;
  details?: Record<string, unknown>;
}

/** RNF01: chame com a mesma transação que grava o fato, para um não existir sem o outro. */
export async function recordEvent(db: Queryable, event: NewEvent): Promise<void> {
  await db.insert(projectEvents).values(event);
}

export function listEvents(
  db: Queryable,
  projectId: string,
  before: number | undefined,
  limit: number,
) {
  return db
    .select({
      id: projectEvents.id,
      type: projectEvents.type,
      actor: users.name,
      details: projectEvents.details,
      createdAt: projectEvents.createdAt,
    })
    .from(projectEvents)
    .innerJoin(users, eq(users.id, projectEvents.actorId))
    .where(
      and(
        eq(projectEvents.projectId, projectId),
        before === undefined ? undefined : lt(projectEvents.id, before),
      ),
    )
    .orderBy(desc(projectEvents.id))
    .limit(limit);
}
