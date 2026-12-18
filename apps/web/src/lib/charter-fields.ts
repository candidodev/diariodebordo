import type { CharterContent } from '@diario/shared';

export type CharterTextField = Exclude<
  keyof CharterContent,
  'specificObjectives' | 'startDate' | 'expectedEndDate'
>;

interface FieldCopy {
  name: CharterTextField;
  label: string;
  hint: string;
  optional: boolean;
}

/** Os textos do termo, na ordem da especificação (RF05). Os objetivos específicos entram após o geral. */
export const CHARTER_FIELDS: readonly FieldCopy[] = [
  {
    name: 'problemStatement',
    label: 'Problema de pesquisa',
    hint: 'Que pergunta a pesquisa quer responder? Escrever como pergunta ajuda.',
    optional: false,
  },
  {
    name: 'generalObjective',
    label: 'Objetivo geral',
    hint: 'Uma frase com o que vocês querem alcançar. Comece com um verbo: medir, comparar, desenvolver.',
    optional: false,
  },
  {
    name: 'justification',
    label: 'Justificativa',
    hint: 'Por que vale a pena pesquisar isso? A quem interessa?',
    optional: true,
  },
  {
    name: 'hypotheses',
    label: 'Hipóteses',
    hint: 'Que resposta vocês esperam encontrar? Nem toda pesquisa tem hipótese.',
    optional: true,
  },
  {
    name: 'initialMethodology',
    label: 'Metodologia inicial',
    hint: 'Como vocês pretendem fazer: materiais, etapas, o que será medido. Pode mudar no caminho.',
    optional: true,
  },
];
