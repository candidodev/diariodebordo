import type { ReactNode } from 'react';
import { Logo } from '@/components/brand/logo';
import { CoverBoard } from '@/components/cover-board';

const PROMISE = 'Registre sua pesquisa do começo ao fim, com a orientação acompanhando.';

/**
 * A porta de entrada é o logo em tamanho de tela: o "D" é a capa do caderno, o formulário é a etiqueta
 * colada nela e o nome vem ao lado. A lombada fica onde vai estar depois de entrar.
 * Em tela estreita a capa ocupa tudo, e o nome vai para cima da etiqueta.
 */
export function Cover({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div data-capa className="flex min-h-dvh">
      <title>{`${title} | Diário de Bordo`}</title>
      <CoverBoard>
        <div className="grid w-full max-w-md gap-4 lg:hidden">
          <Logo tone="negative" className="w-60 max-w-full sm:w-80" />
          <p className="max-w-sm text-lg leading-snug text-folha">{PROMISE}</p>
        </div>
        <section className="etiqueta grid w-full max-w-md gap-6 py-9 pr-10 pl-8 sm:py-11 sm:pr-16 sm:pl-11">
          <h1 className="text-3xl sm:text-4xl">{title}</h1>
          {children}
        </section>
      </CoverBoard>
      <header className="hidden min-w-0 flex-1 content-center gap-7 pr-6 pl-[5vw] lg:grid">
        <p className="font-titulo text-[clamp(4rem,7.4vw,9rem)] leading-[0.95] font-bold tracking-[-0.035em] whitespace-nowrap">
          Diário
          <br />
          de Bordo
        </p>
        <p className="max-w-[26ch] text-2xl leading-snug text-pretty">{PROMISE}</p>
      </header>
    </div>
  );
}
