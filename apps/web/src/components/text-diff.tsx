import { diffArrays, diffWordsWithSpace } from 'diff';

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
  return diffWordsWithSpace(before, after).map((part, index) => {
    if (part.added) return <Inserted key={index}>{part.value}</Inserted>;
    if (part.removed) return <Removed key={index}>{part.value}</Removed>;
    return <span key={index}>{part.value}</span>;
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
