import { Archive, Check, Pause, Pencil, PencilLine } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { STATUS_LABELS } from '@diario/shared';
import type { ProjectStatus } from '@diario/shared';
import { cn } from 'cn';

const LOOKS: Record<ProjectStatus, { icon: LucideIcon; className: string }> = {
  draft: { icon: Pencil, className: 'border border-dashed border-traco text-tinta-suave' },
  active: { icon: PencilLine, className: 'bg-caneta-clara text-caneta-forte' },
  paused: { icon: Pause, className: 'bg-pauta text-tinta' },
  completed: { icon: Check, className: 'bg-selo-claro text-selo' },
  archived: { icon: Archive, className: 'bg-pauta text-tinta-suave' },
};

/** Cor, ícone e palavra dizem a mesma coisa: ninguém depende só da cor para entender. */
export function StatusTag({ status, className }: { status: ProjectStatus; className?: string }) {
  const { icon: Icon, className: look } = LOOKS[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[2px_8px_8px_2px] px-2.5 py-1 text-[0.9375rem] leading-none font-semibold',
        look,
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {STATUS_LABELS[status]}
    </span>
  );
}
