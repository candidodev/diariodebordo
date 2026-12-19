import { describe, expect, it } from 'vitest';
import { groupByDay } from '@/lib/group-by-day';

// Fuso dos testes fixado em vite.config.ts: America/Sao_Paulo.
describe('histórico por dia', () => {
  it('mostra cada data uma vez, com a hora em cada registro', () => {
    const days = groupByDay([
      { id: 3, createdAt: '2026-12-18T20:32:00.000Z' },
      { id: 2, createdAt: '2026-12-18T11:05:00.000Z' },
      { id: 1, createdAt: '2026-12-16T13:00:00.000Z' },
    ]);
    expect(
      days.map(({ day, items }) => [day, items.map(({ id, time }) => `${id} ${time}`)]),
    ).toEqual([
      ['18 dez 2026', ['3 17:32', '2 08:05']],
      ['16 dez 2026', ['1 10:00']],
    ]);
  });

  it('separa pelo dia de quem lê, e não pelo do servidor', () => {
    const [first, second] = groupByDay([
      { createdAt: '2026-12-19T01:30:00.000Z' },
      { createdAt: '2026-12-18T12:00:00.000Z' },
    ]);
    expect(first?.day).toBe('18 dez 2026');
    expect(first?.items).toHaveLength(2);
    expect(second).toBeUndefined();
  });
});
