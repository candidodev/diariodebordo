import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { ApiError } from './api';

/** Leva cada erro da API para o campo certo. O que sobrar aparece no topo do formulário. */
export function showApiError<Values extends FieldValues, Output>(
  form: UseFormReturn<Values, unknown, Output>,
  error: unknown,
): void {
  if (!(error instanceof ApiError)) throw error;
  const known = Object.entries(error.fields).filter(([name]) => name in form.getValues());
  known.forEach(([name, message], index) => {
    form.setError(name as Path<Values>, { message }, { shouldFocus: index === 0 });
  });
  if (known.length === 0) form.setError('root', { type: error.code, message: error.message });
}

export const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : 'Algo deu errado. Tente de novo.';
