import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import {
  PROJECT_ROLES,
  ROLE_LABELS,
  canManageTeam,
  inviteMemberSchema,
  rolesLeftEmpty,
} from '@diario/shared';
import type { Member, Project, ProjectRole } from '@diario/shared';
import { Confirm } from '@/components/confirm';
import { Field, FormError } from '@/components/field';
import { RoleSelect } from '@/components/role-select';
import { LoadError, Loading } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { announce } from '@/lib/announce';
import { showApiError } from '@/lib/forms';
import { membersQuery, useChangeRole, useInviteMember, useRemoveMember } from '@/lib/queries';
import { useUser } from '@/lib/session';
import { useProject } from './project-layout';

export function Team() {
  const project = useProject();
  const members = useQuery(membersQuery(project.id));
  const canManage = canManageTeam(project.viewer, project.status);

  if (members.isPending) return <Loading label="Carregando a equipe" />;
  if (members.isError) return <LoadError error={members.error} retry={members.refetch} />;

  return (
    <div className="grid gap-12">
      <title>{`Equipe, ${project.title} | Diário de Bordo`}</title>
      <section aria-labelledby="equipe" className="grid gap-3">
        <h2 id="equipe" className="text-2xl">
          Equipe
        </h2>
        {!canManage && (
          <p className="max-w-prose text-tinta-suave">
            Quem orienta o projeto cuida da equipe. Para incluir ou trocar alguém, fale com essa
            pessoa.
          </p>
        )}
        <ul>
          {members.data.map((member) => (
            <MemberItem
              key={member.userId}
              member={member}
              team={members.data}
              project={project}
              canManage={canManage}
            />
          ))}
        </ul>
      </section>
      {canManage && <InviteForm project={project} />}
    </div>
  );
}

interface MemberItemProps {
  member: Member;
  team: Member[];
  project: Project;
  canManage: boolean;
}

function MemberItem({ member, team, project, canManage }: MemberItemProps) {
  const { user } = useUser();
  const changeRole = useChangeRole(project.id);
  const removeMember = useRemoveMember(project.id);
  const noteId = useId();
  const pending = member.status === 'pending';
  const isSelf = member.userId === user.id;
  // RN02: se só esta pessoa cobre um papel obrigatório, explica antes do clique em vez de falhar depois.
  const [onlyOne] = rolesLeftEmpty(project.status, team, member.userId, null);

  const onRoleChange = (role: ProjectRole) =>
    announce(changeRole.mutateAsync({ userId: member.userId, role }), 'Papel atualizado');
  const onRemove = () =>
    announce(
      removeMember.mutateAsync(member.userId),
      pending ? 'Convite cancelado' : `${member.name} saiu da equipe`,
    );

  return (
    <li className="grid items-start gap-x-6 gap-y-3 border-b py-5 last:border-0 sm:grid-cols-[1fr_auto]">
      <div className="min-w-0">
        <p className="text-lg font-semibold">
          {member.name}
          {isSelf && <span className="font-normal text-tinta-suave"> (você)</span>}
        </p>
        <p className="wrap-anywhere text-tinta-suave">{member.email}</p>
        {member.institution && <p className="text-tinta-suave">{member.institution}</p>}
        {pending && (
          <p className="mt-1">
            <span className="marca-texto">Convite enviado, falta aceitar</span>
          </p>
        )}
      </div>
      {canManage ? (
        <div className="flex flex-wrap items-center gap-3">
          <RoleSelect
            aria-label={`Papel de ${member.name}`}
            aria-describedby={onlyOne ? noteId : undefined}
            value={member.role}
            disabled={Boolean(onlyOne) || changeRole.isPending}
            onChange={(event) => onRoleChange(event.target.value as ProjectRole)}
          />
          {!isSelf && !onlyOne && (
            <Confirm
              trigger={
                <Button variant="outline" disabled={removeMember.isPending}>
                  {pending ? 'Cancelar convite' : 'Remover'}
                </Button>
              }
              title={pending ? 'Cancelar o convite?' : `Remover ${member.name}?`}
              description={
                pending
                  ? `${member.name} não vai mais poder entrar no projeto por este convite.`
                  : `${member.name} perde o acesso ao projeto. O que já registrou continua no histórico.`
              }
              action={pending ? 'Cancelar convite' : 'Remover'}
              variant="destructive"
              onConfirm={onRemove}
            />
          )}
        </div>
      ) : (
        <p className="font-semibold">{ROLE_LABELS[member.role].long}</p>
      )}
      {canManage && onlyOne && (
        <p id={noteId} className="text-[0.9375rem] text-tinta-suave sm:col-span-2">
          É a única pessoa neste papel, que é obrigatório. Para trocar, inclua outra antes.
        </p>
      )}
    </li>
  );
}

function InviteForm({ project }: { project: Project }) {
  const invite = useInviteMember(project.id);
  const suggested: ProjectRole =
    project.team.advisors + project.team.pendingAdvisors === 0 ? 'advisor' : 'student_researcher';
  const form = useForm({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: { email: '', role: suggested },
  });
  const { errors, isSubmitting } = form.formState;

  return (
    <section aria-labelledby="convidar" className="grid gap-5">
      <h2 id="convidar" className="text-2xl">
        Convidar para a equipe
      </h2>
      <form
        noValidate
        className="grid max-w-2xl gap-5"
        onSubmit={form.handleSubmit((values) =>
          invite.mutateAsync(values).then(
            () => {
              toast.success('Convite enviado');
              form.reset({ email: '', role: 'student_researcher' });
            },
            (error: unknown) => showApiError(form, error),
          ),
        )}
      >
        <FormError>{errors.root?.message}</FormError>
        <div className="grid items-start gap-5 sm:grid-cols-[1fr_auto]">
          <Field
            label="E-mail"
            hint="O mesmo que a pessoa usou para criar a conta."
            error={errors.email?.message}
          >
            {(control) => (
              <Input {...control} {...form.register('email')} type="email" autoComplete="off" />
            )}
          </Field>
          <Field label="Papel" hint="O que ela vai fazer no projeto." error={errors.role?.message}>
            {(control) => (
              <RoleSelect {...control} {...form.register('role')} options={PROJECT_ROLES} />
            )}
          </Field>
        </div>
        <Button type="submit" className="justify-self-start" disabled={isSubmitting}>
          Enviar convite
        </Button>
      </form>
    </section>
  );
}
