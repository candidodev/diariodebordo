import { describe, expect, it } from 'vitest';
import { charterState, missingCharterFields, missingRoles, rolesLeftEmpty } from '../src/index.ts';
import type { TeamMember } from '../src/index.ts';

const member = (
  userId: string,
  role: TeamMember['role'],
  status: TeamMember['status'] = 'active',
): TeamMember => ({ userId, role, status });

describe('RN01: composição mínima da equipe', () => {
  it('aceita 1 estudante e 1 orientador com vínculo aceito', () => {
    expect(missingRoles([member('ana', 'student_researcher'), member('caio', 'advisor')])).toEqual(
      [],
    );
  });

  it('não conta convite pendente', () => {
    expect(
      missingRoles([member('ana', 'student_researcher'), member('caio', 'advisor', 'pending')]),
    ).toEqual(['advisor']);
  });

  it('não aceita coorientador no lugar do orientador', () => {
    expect(
      missingRoles([member('ana', 'student_researcher'), member('bia', 'co_advisor')]),
    ).toEqual(['advisor']);
  });
});

describe('RN02: proteção de vínculo obrigatório', () => {
  const team = [
    member('ana', 'student_researcher'),
    member('caio', 'advisor'),
    member('bia', 'co_advisor'),
  ];

  it.each(['active', 'paused', 'completed'] as const)(
    'impede tirar a única pessoa da orientação em projeto %s',
    (status) => {
      expect(rolesLeftEmpty(status, team, 'caio', null)).toEqual(['advisor']);
    },
  );

  it('impede trocar o papel da única pessoa estudante', () => {
    expect(rolesLeftEmpty('active', team, 'ana', 'co_advisor')).toEqual(['student_researcher']);
  });

  it('libera quando outra pessoa cobre o papel', () => {
    const larger = [...team, member('davi', 'advisor')];
    expect(rolesLeftEmpty('active', larger, 'caio', null)).toEqual([]);
  });

  it('não protege rascunho nem projeto arquivado', () => {
    expect(rolesLeftEmpty('draft', team, 'caio', null)).toEqual([]);
    expect(rolesLeftEmpty('archived', team, 'caio', null)).toEqual([]);
  });

  it('libera a saída da coorientação', () => {
    expect(rolesLeftEmpty('active', team, 'bia', null)).toEqual([]);
  });
});

describe('Termo de abertura', () => {
  it('exige problema e objetivo geral, e justificativa só nas revisões (RF06)', () => {
    const blank = { problemStatement: ' ', generalObjective: '', changeReason: null };
    expect(missingCharterFields(blank, false)).toEqual(['problemStatement', 'generalObjective']);
    const filled = { problemStatement: 'P', generalObjective: 'O', changeReason: '  ' };
    expect(missingCharterFields(filled, false)).toEqual([]);
    expect(missingCharterFields(filled, true)).toEqual(['changeReason']);
  });

  it('resume as versões em um estado', () => {
    expect(charterState([])).toBe('none');
    expect(charterState([{ approved: false, submitted: false }])).toBe('draft');
    expect(charterState([{ approved: false, submitted: true }])).toBe('submitted');
    expect(charterState([{ approved: true, submitted: true }])).toBe('approved');
    expect(
      charterState([
        { approved: false, submitted: false },
        { approved: true, submitted: true },
      ]),
    ).toBe('revision_draft');
    expect(
      charterState([
        { approved: false, submitted: true },
        { approved: true, submitted: true },
      ]),
    ).toBe('revision_submitted');
  });
});
