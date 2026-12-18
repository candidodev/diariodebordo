import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import { loginSchema } from '@diario/shared';
import { Field, FormError } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { showApiError } from '@/lib/forms';
import { useSession } from '@/lib/session';
import { Cover } from './cover';

export function SignIn() {
  const { signIn } = useSession();
  const location = useLocation();
  const notice: unknown = location.state?.notice;
  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: false },
  });
  const { errors, isSubmitting } = form.formState;

  return (
    <Cover title="Entrar">
      {typeof notice === 'string' && (
        <p role="status" className="rounded-md bg-selo-claro px-4 py-3 font-semibold text-selo">
          {notice}
        </p>
      )}
      <form
        noValidate
        className="grid gap-5"
        onSubmit={form.handleSubmit((values) =>
          signIn(values).catch((error: unknown) => showApiError(form, error)),
        )}
      >
        <FormError>{errors.root?.message}</FormError>
        <Field label="E-mail" error={errors.email?.message}>
          {(control) => (
            <Input {...control} {...form.register('email')} type="email" autoComplete="email" />
          )}
        </Field>
        <Field label="Senha" error={errors.password?.message}>
          {(control) => (
            <Input
              {...control}
              {...form.register('password')}
              type="password"
              autoComplete="current-password"
            />
          )}
        </Field>
        <Controller
          control={form.control}
          name="remember"
          render={({ field }) => (
            <div className="flex items-start gap-3">
              <Checkbox
                id="remember"
                className="mt-0.5"
                checked={field.value ?? false}
                onCheckedChange={(checked) => {
                  field.onChange(checked === true);
                }}
              />
              <Label htmlFor="remember" className="grid gap-0.5 font-normal">
                Continuar conectado neste aparelho
                <span className="text-[0.9375rem] text-tinta-suave">
                  Deixe desmarcado em computador compartilhado.
                </span>
              </Label>
            </div>
          )}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <Button type="submit" disabled={isSubmitting}>
            Entrar
          </Button>
          <Button variant="link" asChild>
            <Link to="/esqueci-a-senha">Esqueci a senha</Link>
          </Button>
        </div>
      </form>
      <p className="border-t pt-5">
        Ainda não tem conta?{' '}
        <Button variant="link" asChild>
          <Link to="/criar-conta">Criar conta</Link>
        </Button>
      </p>
    </Cover>
  );
}
