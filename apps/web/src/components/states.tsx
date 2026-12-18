import type { ReactNode } from 'react';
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

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="canto-folha grid justify-items-start gap-3 border border-dashed border-traco p-6 sm:p-10">
      <h2 className="text-2xl">{title}</h2>
      <div className="grid max-w-prose justify-items-start gap-5 text-lg">{children}</div>
    </div>
  );
}
