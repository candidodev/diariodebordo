import type { ReactNode } from 'react';
import { Notebook } from '@/components/notebook';
import { Button } from '@/components/ui/button';
import { messageOf } from '@/lib/forms';

/** Só aparece se demorar, para telas rápidas não piscarem. */
export function Loading({ label = 'Carregando' }: { label?: string }) {
  return (
    <p
      role="status"
      className="animate-in py-10 text-tinta-suave delay-300 duration-300 fill-mode-backwards fade-in-0"
    >
      {label}…
    </p>
  );
}

export function LoadError({ error, retry }: { error: unknown; retry: () => unknown }) {
  return (
    <div role="alert" className="grid justify-items-start gap-4 py-10">
      <p className="max-w-prose">{messageOf(error)}</p>
      <Button variant="outline" onClick={() => void retry()}>
        Tentar de novo
      </Button>
    </div>
  );
}

/** Estante vazia: o contorno de um caderno esperando ser criado, e como fazer isso. */
export function EmptyShelf({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid items-center gap-x-14 gap-y-8 sm:grid-cols-[minmax(0,17rem)_1fr]">
      <Notebook title="" code="" status="draft" />
      <div className="grid justify-items-start gap-4">
        <h2 className="text-3xl">{title}</h2>
        <div className="grid max-w-prose justify-items-start gap-6 text-lg text-pretty">
          {children}
        </div>
      </div>
    </div>
  );
}
