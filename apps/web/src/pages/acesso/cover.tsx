import type { ReactNode } from 'react';
import { Logo } from '@/components/brand/logo';

/**
 * A porta de entrada é a capa do caderno, e o formulário é a etiqueta colada nela:
 * nome, escola, de quem é. Quem já encapou caderno reconhece.
 */
export function Cover({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div data-capa className="flex min-h-dvh bg-capa">
      <title>{`${title} | Diário de Bordo`}</title>
      <div className="w-5 shrink-0 bg-lombada sm:w-16 lg:w-24" />
      <main className="grid flex-1 content-start justify-items-center gap-8 px-4 py-8 sm:py-12">
        <Logo tone="negative" className="w-64 sm:w-88" />
        <section className="w-full max-w-xl rounded-xl bg-folha p-2.5">
          <div className="grid gap-7 rounded-lg border-2 border-caneta px-5 py-7 sm:px-9 sm:py-9">
            <div className="grid gap-2">
              <h1 className="text-3xl sm:text-4xl">{title}</h1>
              {intro && <p className="text-lg text-tinta-suave">{intro}</p>}
            </div>
            {children}
          </div>
        </section>
      </main>
    </div>
  );
}
