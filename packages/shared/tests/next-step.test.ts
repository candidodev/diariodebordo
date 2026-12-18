import { describe, expect, it } from 'vitest';
import { activationSteps, nextStep } from '../src/index.ts';
import type { ProjectProgress, Viewer } from '../src/index.ts';

const student: Viewer = { role: 'student_researcher', isCreator: true };
const advisor: Viewer = { role: 'advisor', isCreator: false };

const project = (
  changes: Partial<ProjectProgress> = {},
  team: Partial<ProjectProgress['team']> = {},
) => ({
  status: 'draft' as const,
  charterState: 'none' as const,
  team: {
    students: 1,
    advisors: 0,
    coAdvisors: 0,
    pendingStudents: 0,
    pendingAdvisors: 0,
    ...team,
  },
  ...changes,
});

describe('de quem é a vez', () => {
  it('pede para convidar a orientação logo depois de criar o projeto', () => {
    expect(nextStep(project(), student)).toMatchObject({ canAct: true, target: 'equipe' });
  });

  it('não deixa o estudante parado enquanto o convite não é aceito', () => {
    expect(nextStep(project({}, { pendingAdvisors: 1 }), student)).toMatchObject({
      canAct: true,
      target: 'termo',
    });
  });

  it('passa a vez para a orientação quando o termo é enviado', () => {
    const sent = project({ charterState: 'submitted' }, { advisors: 1 });
    expect(nextStep(sent, student)).toMatchObject({ canAct: false, target: 'termo' });
    expect(nextStep(sent, advisor)).toMatchObject({ canAct: true, target: 'termo' });
  });

  it('chama a orientação para ativar quando está tudo pronto', () => {
    const ready = project({ charterState: 'approved' }, { advisors: 1 });
    expect(nextStep(ready, advisor)).toMatchObject({ canAct: true, target: 'ativar' });
    expect(nextStep(ready, student)).toMatchObject({ canAct: false, target: 'ativar' });
  });

  it('não libera a ativação sem a equipe mínima (RN01)', () => {
    const steps = activationSteps(project({ charterState: 'approved' }), advisor);
    expect(steps.find((step) => step.id === 'activate')?.canAct).toBe(false);
  });

  it('fica em silêncio quando não há pendência', () => {
    const running = project({ status: 'active', charterState: 'approved' }, { advisors: 1 });
    expect(nextStep(running, student)).toBeNull();
    expect(nextStep(running, advisor)).toBeNull();
  });

  it('avisa sobre a revisão do termo em projeto em andamento', () => {
    const revised = project(
      { status: 'active', charterState: 'revision_submitted' },
      { advisors: 1 },
    );
    expect(nextStep(revised, advisor)?.canAct).toBe(true);
    expect(nextStep(revised, student)?.canAct).toBe(false);
  });
});
