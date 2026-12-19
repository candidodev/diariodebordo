import type { UseFormRegisterReturn } from 'react-hook-form';
import { Field } from '@/components/field';
import { Input } from '@/components/ui/input';

interface ProjectFieldProps {
  error: string | undefined;
  registration: UseFormRegisterReturn;
  inSheet?: boolean;
}

export function TitleField({
  error,
  registration,
  inSheet,
  hint,
}: ProjectFieldProps & { hint?: string }) {
  return (
    <Field label="Título" hint={hint} error={error} inSheet={inSheet}>
      {(control) => <Input {...control} {...registration} autoComplete="off" />}
    </Field>
  );
}

export function CodeField({ error, registration, inSheet }: ProjectFieldProps) {
  return (
    <Field
      inSheet={inSheet}
      label="Código"
      hint="Um nome curto que só este projeto usa, como FEIJAO-2026."
      error={error}
    >
      {(control) => (
        <Input
          {...control}
          {...registration}
          autoComplete="off"
          autoCapitalize="characters"
          className="max-w-xs uppercase"
        />
      )}
    </Field>
  );
}
