import { Check } from 'lucide-react';
import type { ProjectStatus } from '@diario/shared';
import { cn } from 'cn';

const COVERS: Record<ProjectStatus, { cover: string; spine: string }> = {
  // Rascunho ainda não tem capa: é papel com a lombada marcada.
  draft: {
    cover: 'bg-folha outline-2 -outline-offset-2 outline-dashed outline-traco',
    spine: 'bg-pauta',
  },
  active: { cover: 'bg-capa', spine: 'bg-lombada' },
  paused: { cover: 'bg-lombada-clara', spine: 'bg-traco' },
  completed: { cover: 'bg-capa', spine: 'bg-lombada' },
  archived: { cover: 'bg-traco', spine: 'bg-tinta-suave' },
};

interface NotebookProps {
  title: string;
  code: string;
  status: ProjectStatus;
  size?: 'small' | 'large';
  className?: string;
}

/** Cada projeto é um caderno: capa, lombada e etiqueta. Decorativo, o texto real vem ao lado. */
export function Notebook({ title, code, status, size = 'small', className }: NotebookProps) {
  const { cover, spine } = COVERS[status];
  const large = size === 'large';
  return (
    <div
      aria-hidden
      className={cn(
        'relative flex shrink-0 overflow-hidden',
        large
          ? 'h-96 w-72 rounded-[4px_28px_28px_4px]'
          : 'h-24 w-[4.5rem] rounded-[2px_10px_10px_2px]',
        cover,
        className,
      )}
    >
      <div className={cn(spine, large ? 'w-10' : 'w-2.5')} />
      <div className={cn('flex-1', large ? 'p-7' : 'p-2')}>
        <div
          className={cn(
            'flex flex-col bg-folha',
            large ? 'min-h-40 rounded-md p-4 ring-2 ring-caneta ring-inset' : 'h-9 rounded-[3px]',
            status === 'draft' && !large && 'bg-papel',
          )}
        >
          {large ? (
            <>
              <span className="line-clamp-4 font-titulo text-xl leading-tight font-semibold break-words">
                {title || 'Título do projeto'}
              </span>
              <span className="mt-auto border-t border-traco pt-2 wrap-anywhere">
                {code || 'Código'}
              </span>
            </>
          ) : (
            <span className="m-auto h-0.5 w-5 rounded bg-caneta" />
          )}
        </div>
      </div>
      {status === 'completed' && (
        <Check
          className={cn(
            'absolute text-folha',
            large ? 'right-7 bottom-7 size-12' : 'right-2 bottom-2 size-5',
          )}
          strokeWidth={3}
        />
      )}
    </div>
  );
}
