import { useId } from 'react';
import type { ReactNode } from 'react';
import { cn } from 'cn';
import { Label } from '@/components/ui/label';

export interface ControlProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

interface FieldProps {
  label: string;
  /** Fica antes do campo: é para ler antes de escrever. */
  hint?: ReactNode;
  error?: string | undefined;
  optional?: boolean;
  className?: string;
  children: (control: ControlProps) => ReactNode;
}

/** Rótulo, ajuda e erro ligados ao controle, para o leitor de tela anunciar tudo junto. */
export function Field({ label, hint, error, optional, className, children }: FieldProps) {
  const id = useId();
  const hintId = `${id}-ajuda`;
  const errorId = `${id}-erro`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ');
  return (
    <div className={cn('grid gap-1.5', className)}>
      <div>
        <Label htmlFor={id}>
          {label}
          {optional && <span className="font-normal text-tinta-suave">(opcional)</span>}
        </Label>
        {hint && (
          <p id={hintId} className="text-[0.9375rem] text-tinta-suave">
            {hint}
          </p>
        )}
      </div>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy || undefined,
      })}
      {error && (
        <p id={errorId} className="text-[0.9375rem] font-semibold text-correcao">
          {error}
        </p>
      )}
    </div>
  );
}

/** Erro que não pertence a um campo só. */
export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-md bg-correcao-clara px-4 py-3 font-semibold text-correcao">
      {children}
    </p>
  );
}
