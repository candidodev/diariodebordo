import { describe, expect, it } from 'vitest';
import type { ProjectEvent, ProjectEventType } from '@diario/shared';
import { describeEvent } from '@/lib/describe-event';

const phrase = (type: ProjectEventType, details: ProjectEvent['details'] = {}) =>
  describeEvent({ id: 1, type, actor: 'Ana', details, createdAt: '2026-12-18T12:00:00.000Z' });

describe('histórico em português', () => {
  it('conta mudanças de estado pelo que significam', () => {
    const change = (from: string, to: string) => phrase('project.status_changed', { from, to });
    expect(change('draft', 'active')).toBe('ativou o projeto');
    expect(change('paused', 'active')).toBe('retomou o projeto');
    expect(change('completed', 'active')).toBe('reabriu o projeto');
    expect(change('active', 'archived')).toBe('arquivou o projeto');
  });

  it('diz quem e em qual papel', () => {
    expect(phrase('member.invited', { name: 'Caio', role: 'advisor' })).toBe(
      'convidou Caio como professor(a) orientador(a)',
    );
    expect(phrase('member.removed', { name: 'Bia' })).toBe('tirou Bia da equipe');
  });

  it('diferencia o termo original das revisões', () => {
    expect(phrase('charter.approved', { version: 1 })).toBe('aprovou o termo de abertura');
    expect(phrase('charter.approved', { version: 2 })).toBe('aprovou a versão 2 do termo');
    expect(phrase('charter.updated', { version: 1 })).toBe('gravou mudanças no termo de abertura');
    expect(phrase('charter.updated', { version: 3 })).toBe('gravou mudanças na versão 3 do termo');
  });

  it('conta só o que mudou nos dados do projeto', () => {
    const from = { title: 'Feijão', code: 'F-1' };
    expect(phrase('project.updated', { from, to: { title: 'Soja', code: 'F-1' } })).toBe(
      'mudou o título para "Soja"',
    );
    expect(phrase('project.updated', { from, to: { title: 'Soja', code: 'S-1' } })).toBe(
      'mudou o título para "Soja" e o código para S-1',
    );
  });
});
