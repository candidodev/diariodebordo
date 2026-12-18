import { ROLE_LABELS, STATUS_LABELS } from '@diario/shared';
import type { ProjectEvent, ProjectRole, ProjectStatus } from '@diario/shared';

const roleName = (value: unknown) =>
  ROLE_LABELS[value as ProjectRole]?.long.toLowerCase() ?? 'outro papel';

function describeStatus(from: unknown, to: unknown): string {
  switch (to as ProjectStatus) {
    case 'active':
      if (from === 'draft') return 'ativou o projeto';
      return from === 'paused' ? 'retomou o projeto' : 'reabriu o projeto';
    case 'paused':
      return 'pausou o projeto';
    case 'completed':
      return 'concluiu o projeto';
    case 'archived':
      return 'arquivou o projeto';
    default:
      return `mudou o estado para ${STATUS_LABELS[to as ProjectStatus] ?? 'outro'}`;
  }
}

function describeUpdate(from: unknown, to: unknown): string {
  const before = from as { title?: string; code?: string } | undefined;
  const after = to as { title?: string; code?: string } | undefined;
  const changes = [
    before?.title !== after?.title && `o título para "${after?.title ?? ''}"`,
    before?.code !== after?.code && `o código para ${after?.code ?? ''}`,
  ].filter(Boolean);
  return `mudou ${changes.join(' e ')}`;
}

/** Continua a frase depois do nome de quem fez: "Ana" + "convidou Caio como orientador(a)". */
export function describeEvent({ type, details }: ProjectEvent): string {
  const { name, role, from, to, version } = details;
  const person = String(name);
  const first = version === 1;
  const charter = first ? 'o termo de abertura' : `a versão ${String(version)} do termo`;
  switch (type) {
    case 'project.created':
      return 'criou o projeto';
    case 'project.updated':
      return describeUpdate(from, to);
    case 'project.status_changed':
      return describeStatus(from, to);
    case 'member.invited':
      return `convidou ${person} como ${roleName(role)}`;
    case 'member.accepted':
      return `entrou na equipe como ${roleName(role)}`;
    case 'member.declined':
      return `recusou o convite para ser ${roleName(role)}`;
    case 'member.role_changed':
      return `mudou o papel de ${person} para ${roleName(to)}`;
    case 'member.removed':
      return `tirou ${person} da equipe`;
    case 'charter.created':
      return `começou ${charter}`;
    case 'charter.updated':
      return `gravou mudanças ${first ? 'no' : 'na'} ${charter.slice(2)}`;
    case 'charter.submitted':
      return `enviou ${charter} para aprovação`;
    case 'charter.approved':
      return `aprovou ${charter}`;
    case 'charter.discarded':
      return `descartou ${charter}`;
  }
}
