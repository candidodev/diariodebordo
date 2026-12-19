import type { ComponentProps, ReactNode } from 'react';
import { cn } from 'cn';

interface SheetRowProps extends ComponentProps<'div'> {
  /** Quem, quando ou qual. No celular vai para cima do texto. */
  margin?: ReactNode;
  /** Passada de marca-texto de ponta a ponta: é a vez de quem está olhando. */
  turn?: boolean;
}

/**
 * Um trecho da folha (classe `folha`): a margem à esquerda da linha, o texto à direita.
 * A primeira linha dos dois lados fica na mesma altura, para o olho ir de um ao outro.
 */
export function SheetRow({ margin, turn = false, className, children, ...props }: SheetRowProps) {
  return (
    <div
      {...props}
      className={cn(
        'grid gap-y-1.5 px-5 py-4 sm:px-8 md:grid-cols-[var(--largura-margem)_minmax(0,1fr)] md:items-baseline md:px-0',
        // Multiplicado sobre a folha, o amarelo deixa a linha da margem aparecer, como uma caneta de verdade.
        turn && 'bg-marca py-5 mix-blend-multiply',
        className,
      )}
    >
      <div className={cn('min-w-0 md:pr-5 md:pl-8', !margin && 'max-md:hidden')}>{margin}</div>
      <div className="min-w-0 md:pr-10 md:pl-8">{children}</div>
    </div>
  );
}

/** O número da folha, grande na margem. Quem usa escolhe a cor, que diz em que pé ela está. */
export function SheetNumber({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span
      aria-hidden
      className={cn('block font-titulo text-7xl leading-[0.8] font-bold md:text-8xl', className)}
    >
      {children}
    </span>
  );
}
