import { diffArrays } from 'diff';
import { wordDiff } from '@/lib/word-diff';

/** Datas são trocadas inteiras: comparar pedaço por pedaço viraria um quebra-cabeça. */
export function ValueDiff({ before, after }: { before: string; after: string }) {
  if (before === after) return after;
  return (
    <>
      <Removed>{before}</Removed>
      <Inserted>{after}</Inserted>
    </>
  );
}

/**
 * No caderno de pesquisa não se apaga: risca-se com um traço e escreve-se ao lado.
 * A comparação entre versões segue a mesma regra: trecho retirado riscado em vermelho, novo em azul.
 */
export function TextDiff({ before, after }: { before: string; after: string }) {
  return wordDiff(before, after).map(({ kind, text }, index) => {
    if (kind === 'added') return <Inserted key={index}>{text}</Inserted>;
    if (kind === 'removed') return <Removed key={index}>{text}</Removed>;
    return <span key={index}>{text}</span>;
  });
}

export function ListDiff({ before, after }: { before: string[]; after: string[] }) {
  return diffArrays(before, after).flatMap((part, index) =>
    part.value.map((item, position) => (
      <li key={`${index}-${position}`}>
        {part.added ? <Inserted>{item}</Inserted> : part.removed ? <Removed>{item}</Removed> : item}
      </li>
    )),
  );
}

function Inserted({ children }: { children: string }) {
  return (
    <ins className="bg-caneta-clara text-caneta-forte decoration-2 underline-offset-4 [del+&]:ml-1">
      <span className="sr-only"> [incluído:] </span>
      {children}
      <span className="sr-only"> [fim] </span>
    </ins>
  );
}

function Removed({ children }: { children: string }) {
  return (
    <del className="text-correcao decoration-2">
      <span className="sr-only"> [retirado:] </span>
      {children}
      <span className="sr-only"> [fim] </span>
    </del>
  );
}
