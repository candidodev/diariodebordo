import { describe, expect, it } from 'vitest';
import { createProjectSchema } from '@diario/shared';
import { formatDay, formatMoment, suggestCode } from '@/lib/format';

// Fuso dos testes fixado em vite.config.ts: America/Sao_Paulo.
describe('datas', () => {
  it('não empurra data sem hora para o dia anterior', () => {
    expect(formatDay('2026-03-01')).toBe('1 de março de 2026');
    expect(formatDay('2026-12-31')).toBe('31 de dezembro de 2026');
  });

  it('mostra data e hora curtas no fuso de quem lê', () => {
    expect(formatMoment('2026-12-18T19:37:00.000Z')).toEqual({ day: '18 dez 2026', time: '16:37' });
    expect(formatMoment('2026-12-19T01:00:00.000Z').day).toBe('18 dez 2026');
  });
});

describe('sugestão de código', () => {
  it('usa a primeira palavra com conteúdo, sem acento', () => {
    expect(suggestCode('Germinação de feijão', 2026)).toBe('GERMINACAO-2026');
    expect(suggestCode('O uso de água de chuva', 2026)).toBe('AGUA-2026');
  });

  it('não inventa código sem título', () => {
    expect(suggestCode('  ', 2026)).toBe('');
  });

  it('sempre sugere algo que a API aceita', () => {
    for (const title of ['IA na escola', '3D', 'Pré-história: fósseis', 'a'.repeat(200)]) {
      const code = suggestCode(title, 2026);
      const result = createProjectSchema.safeParse({ title: 'Título', code, role: 'advisor' });
      expect(result.success, `${title} → ${code}`).toBe(true);
    }
  });
});
