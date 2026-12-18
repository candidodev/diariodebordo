import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { PROJECT_ROLES, ROLE_LABELS, createProjectSchema } from '@diario/shared';
import type { ProjectRole } from '@diario/shared';
import { FormError } from '@/components/field';
import { Notebook } from '@/components/notebook';
import { CodeField, TitleField } from '@/components/project-fields';
import { Button } from '@/components/ui/button';
import { suggestCode } from '@/lib/format';
import { showApiError } from '@/lib/forms';
import { useCreateProject } from '@/lib/queries';

const ROLE_HELP: Record<ProjectRole, string> = {
  student_researcher: 'Faz a pesquisa: escreve o termo de abertura e registra cada etapa.',
  advisor: 'Orienta: aprova o termo, cuida da equipe e ativa o projeto.',
  co_advisor: 'Apoia a orientação: acompanha e comenta os registros.',
};

export function NewProject() {
  const navigate = useNavigate();
  const createProject = useCreateProject();
  const form = useForm({
    resolver: zodResolver(createProjectSchema),
    defaultValues: { title: '', code: '', role: 'student_researcher' as ProjectRole },
  });
  const { errors, isSubmitting, dirtyFields } = form.formState;
  const [title, code] = useWatch({ control: form.control, name: ['title', 'code'] });

  return (
    <div className="grid gap-8">
      <title>Novo projeto | Diário de Bordo</title>
      <h1 className="text-4xl">Novo projeto</h1>
      <div className="grid items-start gap-12 lg:grid-cols-[1fr_18rem]">
        <form
          noValidate
          className="grid max-w-xl gap-7"
          onSubmit={form.handleSubmit((values) =>
            createProject.mutateAsync(values).then(
              (project) => {
                toast.success('Projeto criado');
                return navigate(`/projetos/${project.id}`);
              },
              (error: unknown) => showApiError(form, error),
            ),
          )}
        >
          <FormError>{errors.root?.message}</FormError>
          <TitleField
            hint="Pode ser provisório. Dá para mudar depois."
            error={errors.title?.message}
            registration={form.register('title', {
              onChange: (event: { target: { value: string } }) => {
                // Sugere o código até a pessoa escrever o dela.
                if (!dirtyFields.code) form.setValue('code', suggestCode(event.target.value));
              },
            })}
          />
          <CodeField error={errors.code?.message} registration={form.register('code')} />
          <fieldset className="grid gap-3">
            <legend className="mb-2 font-semibold">Seu papel neste projeto</legend>
            {PROJECT_ROLES.map((role) => (
              <label
                key={role}
                className="flex cursor-pointer items-start gap-3 rounded-md border border-input bg-folha p-4 has-checked:border-caneta has-checked:bg-caneta-clara has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-caneta"
              >
                <input
                  type="radio"
                  value={role}
                  className="mt-1 size-4 outline-none"
                  {...form.register('role')}
                />
                <span className="grid gap-0.5">
                  <span className="font-semibold">{ROLE_LABELS[role].long}</span>
                  <span className="text-tinta-suave">{ROLE_HELP[role]}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={isSubmitting}>
              Criar projeto
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/projetos">Cancelar</Link>
            </Button>
          </div>
        </form>
        <Notebook
          size="large"
          title={title}
          code={code.toUpperCase()}
          status="active"
          className="hidden lg:flex"
        />
      </div>
    </div>
  );
}
