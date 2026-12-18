import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { registerSchema } from '@diario/shared';
import { Field, FormError } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { showApiError } from '@/lib/forms';
import { useSession } from '@/lib/session';
import { Cover } from './cover';

export function SignUp() {
  const { signUp } = useSession();
  const form = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', institution: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  return (
    <Cover
      title="Criar conta"
      intro="Registre sua pesquisa do começo ao fim, com a orientação acompanhando."
    >
      <form
        noValidate
        className="grid gap-5"
        onSubmit={form.handleSubmit((values) =>
          signUp(values).catch((error: unknown) => showApiError(form, error)),
        )}
      >
        <FormError>{errors.root?.message}</FormError>
        <Field label="Nome" error={errors.name?.message}>
          {(control) => <Input {...control} {...form.register('name')} autoComplete="name" />}
        </Field>
        <Field label="Escola ou instituição" error={errors.institution?.message}>
          {(control) => (
            <Input {...control} {...form.register('institution')} autoComplete="organization" />
          )}
        </Field>
        <Field
          label="E-mail"
          hint="É por ele que convidam você para os projetos."
          error={errors.email?.message}
        >
          {(control) => (
            <Input {...control} {...form.register('email')} type="email" autoComplete="email" />
          )}
        </Field>
        <Field label="Senha" hint="Pelo menos 8 caracteres." error={errors.password?.message}>
          {(control) => (
            <Input
              {...control}
              {...form.register('password')}
              type="password"
              autoComplete="new-password"
            />
          )}
        </Field>
        <Button type="submit" className="justify-self-start" disabled={isSubmitting}>
          Criar conta
        </Button>
      </form>
      <p className="border-t pt-5">
        Já tem conta?{' '}
        <Button variant="link" asChild>
          <Link to="/entrar">Entrar</Link>
        </Button>
      </p>
    </Cover>
  );
}
