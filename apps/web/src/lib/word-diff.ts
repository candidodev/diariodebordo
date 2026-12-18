import { diffWordsWithSpace } from 'diff';

export interface DiffPart {
  kind: 'same' | 'removed' | 'added';
  text: string;
}

/**
 * O que mudou entre dois textos, em trechos que dão para ler.
 * Palavra por palavra, "taxa de germinação" trocada por "germinação e o comprimento" vira um picadinho
 * de riscos e acréscimos. Aqui, mudanças separadas só por espaço viram um trecho riscado e um escrito.
 */
export function wordDiff(before: string, after: string): DiffPart[] {
  const parts: DiffPart[] = [];
  let removed = '';
  let added = '';

  const push = (kind: DiffPart['kind'], text: string) => {
    const last = parts.at(-1);
    if (!text) return;
    if (last?.kind === kind) last.text += text;
    else parts.push({ kind, text });
  };
  const flush = () => {
    // O espaço que sobra igual nos dois lados não foi riscado nem escrito.
    const tail = removed && added ? commonSpaceAtEnd(removed, added) : '';
    const cut = (text: string) => text.slice(0, text.length - tail.length);
    push('removed', cut(removed));
    push(added.trim() ? 'added' : 'same', cut(added));
    push('same', tail);
    removed = '';
    added = '';
  };

  diffWordsWithSpace(before, after).forEach((part, index, all) => {
    if (part.removed) removed += part.value;
    else if (part.added) added += part.value;
    else if ((removed || added) && !part.value.trim() && index < all.length - 1) {
      removed += part.value;
      added += part.value;
    } else {
      flush();
      push('same', part.value);
    }
  });
  flush();
  return parts;
}

function commonSpaceAtEnd(a: string, b: string): string {
  let size = 0;
  while (size < Math.min(a.length, b.length)) {
    const char = a.at(-1 - size);
    if (char !== b.at(-1 - size) || char?.trim()) break;
    size += 1;
  }
  return a.slice(a.length - size);
}
