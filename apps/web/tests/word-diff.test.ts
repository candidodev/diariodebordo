import { describe, expect, it } from 'vitest';
import { wordDiff } from '@/lib/word-diff';

const show = (before: string, after: string) =>
  wordDiff(before, after)
    .map(({ kind, text }) =>
      kind === 'removed' ? `[-${text}-]` : kind === 'added' ? `[+${text}+]` : text,
    )
    .join('');

describe('comparação de textos', () => {
  it('junta mudanças vizinhas em um trecho riscado e um escrito', () => {
    expect(
      show(
        'Medir a taxa de germinação em cinco concentrações de NaCl.',
        'Medir a germinação e o comprimento da raiz em quatro concentrações de NaCl.',
      ),
    ).toBe(
      'Medir a [-taxa de germinação-][+germinação e o comprimento da raiz+] em [-cinco-][+quatro+] concentrações de NaCl.',
    );
  });

  it('marca só o trecho que saiu ou que entrou', () => {
    expect(show('Regar todo dia cedo', 'Regar cedo')).toBe('Regar [-todo dia -]cedo');
    expect(show('Regar cedo', 'Regar todo dia cedo')).toBe('Regar [+todo dia +]cedo');
  });

  it('deixa intacto o texto que não mudou', () => {
    expect(show('Igual.\n\nCom dois parágrafos.', 'Igual.\n\nCom dois parágrafos.')).toBe(
      'Igual.\n\nCom dois parágrafos.',
    );
  });

  it('sempre permite reconstruir os dois textos', () => {
    const pairs: [string, string][] = [
      ['', 'Texto novo inteiro.'],
      ['Texto que saiu inteiro.', ''],
      ['a b c d e', 'a x c y e'],
      ['uma linha\noutra linha', 'uma linha só\n\noutra'],
      ['fim com espaço ', 'fim  com espaço'],
    ];
    for (const [before, after] of pairs) {
      const parts = wordDiff(before, after);
      const without = (kind: string) =>
        parts
          .filter((part) => part.kind !== kind)
          .map((part) => part.text)
          .join('');
      expect(without('removed'), `novo: ${after}`).toBe(after);
      expect(without('added').replace(/\s+/g, ' '), `antigo: ${before}`).toBe(
        before.replace(/\s+/g, ' '),
      );
    }
  });
});
