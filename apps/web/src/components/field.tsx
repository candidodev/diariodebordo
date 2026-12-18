import { useId } from 'react';
import type { ReactNode } from 'react';
import { cn } from 'cn';
import { SheetRow } from '@/components/sheet';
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
  /** Em uma folha, o rótulo e a ajuda ficam na margem, e o campo do outro lado da linha. */
  inSheet?: boolean;
  className?: string;
  children: (control: ControlProps) => ReactNode;
}

/** Rótulo, ajuda e erro ligados ao controle, para o leitor de tela anunciar tudo junto. */
export function Field({ label, hint, error, optional, inSheet, className, children }: FieldProps) {
  const id = useId();
  const hintId = `${id}-ajuda`;
  const errorId = `${id}-erro`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ');

  const caption = (
    <div>
      <Label htmlFor={id} className={cn(inSheet && 'flex-wrap gap-x-2 gap-y-0')}>
        {label}
        {optional && <span className="font-normal text-tinta-suave">(opcional)</span>}
      </Label>
      {hint && <FieldHint id={hintId}>{hint}</FieldHint>}
    </div>
  );
  const control = (
    <>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy || undefined,
      })}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </>
  );

  if (inSheet) {
    return (
      <SheetRow
        className={cn('md:items-start', className)}
        margin={<div className="md:pt-2.5">{caption}</div>}
      >
        <div className="grid gap-1.5">{control}</div>
      </SheetRow>
    );
  }
  return (
    <div className={cn('grid gap-1.5', className)}>
      {caption}
      {control}
    </div>
  );
}

export function FieldHint({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="text-[0.9375rem] leading-snug text-pretty text-tinta-suave md:mt-0.5">
      {children}
    </p>
  );
}

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="text-[0.9375rem] font-semibold text-correcao">
      {children}
    </p>
  );
}

/** Erro que não pertence a um campo só. */
export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="canto-campo bg-correcao-clara px-4 py-3 font-semibold text-correcao">
      {children}
    </p>
  );
}
