import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';
import { resetPasswordSchema } from '@diario/shared';
import { Field, FormError } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { showApiError } from '@/lib/forms';
import { useSession } from '@/lib/session';
import { Cover } from './cover';

export function ResetPassword() {
  const navigate = useNavigate();
  const { resetPassword } = useSession();
  // O token vem depois do "#", que o navegador não envia para servidor nenhum.
  const token = useLocation().hash.slice(1);
  const form = useForm({
    resolver: zodResolver(resetPasswordSchema.pick({ password: true })),
    defaultValues: { password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  if (!token) {
    return (
      <Cover title="Link incompleto">
        <div className="grid justify-items-start gap-5 text-lg">
          <p>Abra o link direto do e-mail que enviamos, ou peça um novo.</p>
          <Button asChild>
            <Link to="/esqueci-a-senha">Pedir novo link</Link>
          </Button>
        </div>
      </Cover>
    );
  }

  return (
    <Cover
      title="Escolha sua nova senha"
      intro="Ao trocar a senha, sua conta sai de todos os aparelhos em que estava aberta."
    >
      <form
        noValidate
        className="grid gap-5"
        onSubmit={form.handleSubmit(({ password }) =>
          resetPassword({ token, password }).then(
            () =>
              navigate('/entrar', {
                replace: true,
                state: { notice: 'Senha trocada. Entre com a nova.' },
              }),
            (error: unknown) => showApiError(form, error),
          ),
        )}
      >
        <FormError>
          {errors.root && (
            <>
              {errors.root.message}{' '}
              <Link to="/esqueci-a-senha" className="underline">
                Pedir novo link
              </Link>
            </>
          )}
        </FormError>
        <Field label="Nova senha" hint="Pelo menos 8 caracteres." error={errors.password?.message}>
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
          Trocar senha
        </Button>
      </form>
    </Cover>
  );
}
