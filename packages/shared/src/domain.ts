/** Vocabulário do domínio. Os identificadores são os da especificação de requisitos (issue #1). */

export const PROJECT_ROLES = ['student_researcher', 'advisor', 'co_advisor'] as const;
export type ProjectRole = (typeof PROJECT_ROLES)[number];

export const PROJECT_STATUSES = ['draft', 'active', 'paused', 'completed', 'archived'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const MEMBERSHIP_STATUSES = ['pending', 'active'] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

/**
 * Em que ponto está o Termo de Abertura de um projeto.
 * `revision_*` só existe depois da primeira aprovação (RF06).
 */
export const CHARTER_STATES = [
  'none',
  'draft',
  'submitted',
  'approved',
  'revision_draft',
  'revision_submitted',
] as const;
export type CharterState = (typeof CHARTER_STATES)[number];

export const PROJECT_EVENT_TYPES = [
  'project.created',
  'project.updated',
  'project.status_changed',
  'member.invited',
  'member.accepted',
  'member.declined',
  'member.role_changed',
  'member.removed',
  'charter.created',
  'charter.updated',
  'charter.submitted',
  'charter.approved',
  'charter.discarded',
] as const;
export type ProjectEventType = (typeof PROJECT_EVENT_TYPES)[number];

export const ROLE_LABELS: Record<ProjectRole, { short: string; long: string }> = {
  student_researcher: { short: 'Estudante', long: 'Estudante pesquisador(a)' },
  advisor: { short: 'Orientação', long: 'Professor(a) orientador(a)' },
  co_advisor: { short: 'Coorientação', long: 'Coorientador(a)' },
};

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  draft: 'Rascunho',
  active: 'Em andamento',
  paused: 'Pausado',
  completed: 'Concluído',
  archived: 'Arquivado',
};
