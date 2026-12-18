/**
 * Quem está com a bola?
 * O maior risco da jornada é o projeto parar sem ninguém perceber de quem é a vez.
 * Estas funções respondem isso para cada pessoa, na lista de projetos e na página do projeto.
 */
import type { CharterState, ProjectStatus } from './domain.ts';
import { canApproveCharter, canChangeStatus, canManageTeam } from './rules.ts';
import type { Viewer } from './rules.ts';

export interface TeamSummary {
  students: number;
  advisors: number;
  coAdvisors: number;
  pendingStudents: number;
  pendingAdvisors: number;
}

export interface ProjectProgress {
  status: ProjectStatus;
  charterState: CharterState;
  team: TeamSummary;
}

export type StepId = 'advisor' | 'student' | 'charter' | 'activate';
export type StepTarget = 'equipe' | 'termo' | 'ativar';

export interface Step {
  id: StepId;
  title: string;
  done: boolean;
  /** Verdadeiro quando quem está olhando pode resolver este passo agora. */
  canAct: boolean;
  /** O que fazer, ou por quem se espera. */
  detail: string;
  target: StepTarget;
}

function roleStep(
  id: 'advisor' | 'student',
  active: number,
  pending: number,
  canInvite: boolean,
): Step {
  const advisor = id === 'advisor';
  const title = advisor ? 'Orientação na equipe' : 'Estudante na equipe';
  const base = { id, title, target: 'equipe' } as const;
  if (active > 0) {
    const people = active === 1 ? '1 pessoa' : `${active} pessoas`;
    const doing = advisor ? 'na orientação' : 'fazendo a pesquisa';
    return { ...base, done: true, canAct: false, detail: `${people} ${doing}.` };
  }
  if (pending > 0) {
    return {
      ...base,
      done: false,
      canAct: false,
      detail: 'Convite enviado. Falta a pessoa aceitar.',
    };
  }
  const who = advisor ? 'quem vai orientar a pesquisa' : 'quem vai fazer a pesquisa';
  return {
    ...base,
    done: false,
    canAct: canInvite,
    detail: canInvite ? `Convide ${who}.` : `Falta convidar ${who}.`,
  };
}

function charterStep(state: CharterState, approver: boolean): Step {
  const base = { id: 'charter', title: 'Termo de abertura aprovado', target: 'termo' } as const;
  switch (state) {
    case 'none':
      return { ...base, done: false, canAct: true, detail: 'Escreva o termo de abertura.' };
    case 'draft':
      return {
        ...base,
        done: false,
        canAct: true,
        detail: 'Termine de escrever o termo e envie para aprovação.',
      };
    case 'submitted':
      return {
        ...base,
        done: false,
        canAct: approver,
        detail: approver
          ? 'Leia e aprove o termo de abertura.'
          : 'Termo enviado. Falta a orientação aprovar.',
      };
    default:
      return { ...base, done: true, canAct: false, detail: 'Termo aprovado pela orientação.' };
  }
}

/** Passos para tirar o projeto do rascunho. A equipe é exigência (RN01); o termo, recomendação. */
export function activationSteps(project: ProjectProgress, viewer: Viewer): Step[] {
  const { team } = project;
  const canInvite = canManageTeam(viewer, project.status);
  const teamReady = team.advisors > 0 && team.students > 0;
  const activator = canChangeStatus(viewer);
  return [
    roleStep('advisor', team.advisors, team.pendingAdvisors, canInvite),
    roleStep('student', team.students, team.pendingStudents, canInvite),
    charterStep(project.charterState, canApproveCharter(viewer)),
    {
      id: 'activate',
      title: 'Projeto ativado',
      done: project.status !== 'draft',
      canAct: activator && teamReady,
      detail: activator
        ? teamReady
          ? 'Ative o projeto para começar a pesquisa.'
          : 'A ativação libera quando a equipe mínima estiver completa.'
        : 'Quem orienta ativa o projeto.',
      target: 'ativar',
    },
  ];
}

export interface NextStep {
  canAct: boolean;
  text: string;
  target: StepTarget;
}

/** O passo mais importante para quem está olhando, ou `null` se não há nada pendente. */
export function nextStep(project: ProjectProgress, viewer: Viewer): NextStep | null {
  if (project.status === 'draft') {
    const open = activationSteps(project, viewer).filter((step) => !step.done);
    const step = open.find((candidate) => candidate.canAct) ?? open[0];
    return step ? { canAct: step.canAct, text: step.detail, target: step.target } : null;
  }
  if (project.status === 'archived') return null;
  if (project.charterState === 'revision_submitted' || project.charterState === 'submitted') {
    const approver = canApproveCharter(viewer);
    const what =
      project.charterState === 'submitted' ? 'o termo de abertura' : 'a revisão do termo';
    return {
      canAct: approver,
      text: approver ? `Leia e aprove ${what}.` : `Falta a orientação aprovar ${what}.`,
      target: 'termo',
    };
  }
  if (project.charterState === 'revision_draft') {
    return {
      canAct: true,
      text: 'Termine a revisão do termo e envie para aprovação.',
      target: 'termo',
    };
  }
  if (project.charterState === 'none' || project.charterState === 'draft') {
    return {
      canAct: true,
      text: 'O projeto está sem termo de abertura aprovado.',
      target: 'termo',
    };
  }
  return null;
}
