/**
 * Regras de negócio puras, sem banco nem rede.
 * A API usa estas funções para bloquear; o site usa as mesmas para explicar o bloqueio antes do clique.
 */
import type { CharterState, MembershipStatus, ProjectRole, ProjectStatus } from './domain.ts';

export interface TeamMember {
  userId: string;
  role: ProjectRole;
  status: MembershipStatus;
}

/** Papéis que todo projeto em curso precisa ter preenchidos (RN01). */
export const REQUIRED_ROLES = ['student_researcher', 'advisor'] as const;
export type RequiredRole = (typeof REQUIRED_ROLES)[number];

/** Estados em que a composição mínima não pode ser desfeita (RN02). */
const PROTECTED_STATUSES: readonly ProjectStatus[] = ['active', 'paused', 'completed'];

/** RN01: papéis obrigatórios que ainda não têm ninguém com vínculo aceito. */
export function missingRoles(members: readonly TeamMember[]): RequiredRole[] {
  return REQUIRED_ROLES.filter(
    (role) => !members.some((member) => member.role === role && member.status === 'active'),
  );
}

/**
 * RN02: papéis que ficariam vazios se `userId` mudasse para `nextRole` (ou saísse, com `null`).
 * Devolve uma lista vazia quando a mudança é permitida.
 */
export function rolesLeftEmpty(
  status: ProjectStatus,
  members: readonly TeamMember[],
  userId: string,
  nextRole: ProjectRole | null,
): RequiredRole[] {
  if (!PROTECTED_STATUSES.includes(status)) return [];
  const after = members.flatMap((member) => {
    if (member.userId !== userId) return [member];
    return nextRole === null ? [] : [{ ...member, role: nextRole }];
  });
  return missingRoles(after);
}

/**
 * RF04: para onde cada estado pode ir.
 * Nenhum volta para `draft`: em rascunho a RN02 não vale, e o projeto perderia a proteção da equipe.
 */
export const STATUS_TRANSITIONS: Record<ProjectStatus, readonly ProjectStatus[]> = {
  draft: ['active', 'archived'],
  active: ['paused', 'completed', 'archived'],
  paused: ['active', 'completed', 'archived'],
  completed: ['active', 'archived'],
  archived: ['active'],
};

export interface Viewer {
  role: ProjectRole;
  isCreator: boolean;
}

/** RF03: quem criou gerencia a equipe no rascunho; a orientação, em qualquer fase. */
export function canManageTeam(viewer: Viewer, status: ProjectStatus): boolean {
  return viewer.role === 'advisor' || (viewer.isCreator && status === 'draft');
}

/** RF04: só a orientação muda o estado do projeto. */
export function canChangeStatus(viewer: Viewer): boolean {
  return viewer.role === 'advisor';
}

/** RN03: só a orientação aprova o termo e suas revisões. */
export function canApproveCharter(viewer: Viewer): boolean {
  return viewer.role === 'advisor';
}

/** Projeto arquivado é só para consulta. */
export function canEditCharter(status: ProjectStatus): boolean {
  return status !== 'archived';
}

export interface CharterCompleteness {
  problemStatement: string;
  generalObjective: string;
  changeReason: string | null;
}
export type CharterRequiredField = keyof CharterCompleteness;

/**
 * O que falta para o termo poder ser enviado e aprovado.
 * Segue o modelo de dados da especificação: problema e objetivo geral são obrigatórios,
 * os demais campos podem ficar em branco. Revisões exigem a justificativa (RF06).
 */
export function missingCharterFields(
  charter: CharterCompleteness,
  isRevision: boolean,
): CharterRequiredField[] {
  const missing: CharterRequiredField[] = [];
  if (!charter.problemStatement.trim()) missing.push('problemStatement');
  if (!charter.generalObjective.trim()) missing.push('generalObjective');
  if (isRevision && !charter.changeReason?.trim()) missing.push('changeReason');
  return missing;
}

/** Resume as versões do termo em um único estado. */
export function charterState(
  versions: readonly { approved: boolean; submitted: boolean }[],
): CharterState {
  const approved = versions.some((version) => version.approved);
  const pending = versions.find((version) => !version.approved);
  if (!pending) return approved ? 'approved' : 'none';
  if (approved) return pending.submitted ? 'revision_submitted' : 'revision_draft';
  return pending.submitted ? 'submitted' : 'draft';
}
