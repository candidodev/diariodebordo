import type { ReactNode } from 'react';
import { cn } from 'cn';

/** Medidas da capa em tamanho de tela. A entrada e a abertura usam as mesmas, para uma virar a outra. */
const SHAPE =
  '[--curva:4rem] [--fio:2px] [--moldura:9px] [--respiro:1rem] lg:[--curva:clamp(14rem,34dvh,19rem)] lg:[--largura-capa:min(max(46rem,86dvh),58vw)] lg:[--respiro:5.5rem]';

/** A capa fechada: lombada à esquerda e, no meio, o que estiver na etiqueta. */
export function CoverBoard({ children }: { children: ReactNode }) {
  return (
    <div
      className={cn(
        SHAPE,
        'flex min-h-dvh min-w-0 flex-1 overflow-hidden bg-capa lg:canto-capa lg:w-(--largura-capa) lg:flex-none lg:rounded-l-none',
      )}
    >
      <div className="w-4 shrink-0 bg-lombada sm:w-12 md:w-20" />
      <main className="grid min-w-0 flex-1 content-center justify-items-center gap-8 px-4 py-8 sm:px-10 sm:py-12 lg:px-(--respiro)">
        {children}
      </main>
    </div>
  );
}

/**
 * Depois do login a capa abre e mostra as folhas. Fica por cima da página, presa na lombada,
 * e some quando termina. Sem `onOpen` ela só cobre a tela, enquanto a página ainda está chegando.
 */
export function OpeningCover({ onOpen }: { onOpen?: () => void }) {
  return (
    <div
      aria-hidden
      onAnimationEnd={onOpen}
      className={cn(
        SHAPE,
        'pointer-events-none fixed inset-y-0 left-0 z-30 grid w-full origin-left place-items-center bg-capa pr-4 pl-8 sm:px-10 md:left-20 md:w-[calc(100%-5rem)] lg:canto-capa lg:w-[calc(var(--largura-capa)-5rem)] lg:rounded-l-none lg:px-(--respiro)',
        onOpen && 'animate-abrir-capa',
      )}
    >
      {/* Em tela estreita o nome fica em cima, e a etiqueta do formulário começa mais para baixo. */}
      <div className="etiqueta h-[min(33rem,70dvh)] w-full max-w-md max-lg:mt-32" />
    </div>
  );
}
