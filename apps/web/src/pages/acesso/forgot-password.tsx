import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { forgotPasswordSchema } from '@diario/shared';
import { Field, FormError } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/forms';
import { Cover } from './cover';

export function ForgotPassword() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });
  const { errors, isSubmitting } = form.formState;

  if (sentTo) {
    return (
      <Cover title="Confira seu e-mail">
        <div className="grid justify-items-start gap-5 text-lg">
          <p>
            Se <strong>{sentTo}</strong> tiver uma conta, o link para criar uma nova senha chega em
            alguns minutos. Ele vale por 1 hora.
          </p>
          <p>Não chegou? Olhe a caixa de spam e confira se o e-mail está escrito certo.</p>
          <Button variant="outline" onClick={() => setSentTo(null)}>
            Corrigir o e-mail
          </Button>
        </div>
      </Cover>
    );
  }

  return (
    <Cover
      title="Criar uma nova senha"
      intro="Digite o e-mail da sua conta. Enviamos um link para você criar outra senha."
    >
      <form
        noValidate
        className="grid gap-5"
        onSubmit={form.handleSubmit((values) =>
          api('POST', '/auth/forgot-password', values).then(
            () => setSentTo(values.email),
            (error: unknown) => showApiError(form, error),
          ),
        )}
      >
        <FormError>{errors.root?.message}</FormError>
        <Field label="E-mail" error={errors.email?.message}>
          {(control) => (
            <Input {...control} {...form.register('email')} type="email" autoComplete="email" />
          )}
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <Button type="submit" disabled={isSubmitting}>
            Enviar link
          </Button>
          <Button variant="link" asChild>
            <Link to="/entrar">Voltar para entrar</Link>
          </Button>
        </div>
      </form>
    </Cover>
  );
}
