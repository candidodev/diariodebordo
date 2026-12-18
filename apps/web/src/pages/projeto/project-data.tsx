import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { canManageTeam, updateProjectSchema } from '@diario/shared';
import { FormError } from '@/components/field';
import { CodeField, TitleField } from '@/components/project-fields';
import { SheetRow } from '@/components/sheet';
import { Button } from '@/components/ui/button';
import { showApiError } from '@/lib/forms';
import { useUpdateProject } from '@/lib/queries';
import { useProject } from './project-layout';

export function ProjectData() {
  const project = useProject();
  const navigate = useNavigate();
  const update = useUpdateProject(project.id);
  const form = useForm({
    resolver: zodResolver(updateProjectSchema),
    defaultValues: { title: project.title, code: project.code },
  });
  const { errors, isSubmitting } = form.formState;

  if (!canManageTeam(project.viewer, project.status)) return <Navigate to=".." replace />;

  return (
    <form
      noValidate
      className="py-5 md:py-9"
      onSubmit={form.handleSubmit((values) =>
        update.mutateAsync(values).then(
          () => {
            toast.success('Dados atualizados');
            return navigate('..', { relative: 'path' });
          },
          (error: unknown) => showApiError(form, error),
        ),
      )}
    >
      <title>{`Dados, ${project.title} | Diário de Bordo`}</title>
      <SheetRow>
        <div className="grid gap-4">
          <h2 className="text-2xl">Título e código do projeto</h2>
          <FormError>{errors.root?.message}</FormError>
        </div>
      </SheetRow>
      <TitleField inSheet error={errors.title?.message} registration={form.register('title')} />
      <CodeField inSheet error={errors.code?.message} registration={form.register('code')} />
      <SheetRow>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={isSubmitting}>
            Gravar dados
          </Button>
          <Button variant="ghost" asChild>
            <Link to=".." relative="path">
              Cancelar
            </Link>
          </Button>
        </div>
      </SheetRow>
    </form>
  );
}
