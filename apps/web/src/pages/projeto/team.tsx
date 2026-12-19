import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { PROJECT_ROLES, canManageTeam, inviteMemberSchema, rolesLeftEmpty } from '@diario/shared';
import type { Member, Project, ProjectRole } from '@diario/shared';
import { Confirm } from '@/components/confirm';
import { Field, FormError } from '@/components/field';
import { RoleSelect } from '@/components/role-select';
import { SheetRow } from '@/components/sheet';
import { LoadError, Loading } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { announce } from '@/lib/announce';
import { showApiError } from '@/lib/forms';
import { membersQuery, useChangeRole, useInviteMember, useRemoveMember } from '@/lib/queries';
import { useUser } from '@/lib/session';
import { useProject } from './project-layout';

/** A equipe se lê por função, e não por pessoa: é assim que se vê o que está faltando. */
const GROUPS: { role: ProjectRole; label: string; empty?: string }[] = [
  {
    role: 'advisor',
    label: 'Orientação',
    empty: 'Ninguém ainda. O projeto só começa com alguém na orientação.',
  },
  { role: 'co_advisor', label: 'Coorientação' },
  {
    role: 'student_researcher',
    label: 'Pesquisa',
    empty: 'Ninguém ainda. O projeto só começa com alguém fazendo a pesquisa.',
  },
];

export function Team() {
  const project = useProject();
  const members = useQuery(membersQuery(project.id));
  const canManage = canManageTeam(project.viewer, project.status);

  if (members.isPending || members.isError) {
    return (
      <SheetRow className="py-8">
        {members.isError ? (
          <LoadError error={members.error} retry={members.refetch} />
        ) : (
          <Loading label="Carregando a equipe" />
        )}
      </SheetRow>
    );
  }

  return (
    <div className="py-5 md:py-9">
      <title>{`Equipe, ${project.title} | Diário de Bordo`}</title>
      <h2 className="sr-only">Equipe</h2>
      {GROUPS.map(({ role, label, empty }) => {
        const people = members.data.filter((member) => member.role === role);
        if (people.length === 0 && !empty) return null;
        return (
          <SheetRow key={role} margin={<h3 className="text-lg">{label}</h3>}>
            {people.length === 0 ? (
              <p className="text-tinta-suave">{empty}</p>
            ) : (
              <ul className="grid gap-6">
                {people.map((member) => (
                  <MemberItem
                    key={member.userId}
                    member={member}
                    team={members.data}
                    project={project}
                    canManage={canManage}
                  />
                ))}
              </ul>
            )}
          </SheetRow>
        );
      })}
      {canManage ? (
        <InviteForm project={project} />
      ) : (
        <SheetRow className="pt-6">
          <p className="max-w-prose text-tinta-suave">
            Quem orienta o projeto cuida da equipe. Para incluir ou trocar alguém, fale com essa
            pessoa.
          </p>
        </SheetRow>
      )}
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
  const pending = member.status === 'pending';
  const isSelf = member.userId === user.id;
  // RN02: se só esta pessoa cobre um papel obrigatório, explica em vez de mostrar um botão que falharia.
  const [onlyOne] = rolesLeftEmpty(project.status, team, member.userId, null);

  const onRoleChange = (role: ProjectRole) =>
    announce(changeRole.mutateAsync({ userId: member.userId, role }), 'Papel atualizado');
  const onRemove = () =>
    announce(
      removeMember.mutateAsync(member.userId),
      pending ? 'Convite cancelado' : `${member.name} saiu da equipe`,
    );

  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-prose">
        <p className="text-lg font-semibold">
          {member.name}
          {isSelf && <span className="font-normal text-tinta-suave"> (você)</span>}
        </p>
        <p className="wrap-anywhere text-tinta-suave">{member.email}</p>
        {member.institution && <p className="text-tinta-suave">{member.institution}</p>}
        {pending && (
          // Tracejado, como tudo que ainda não vale. O amarelo é só para a vez de quem está olhando.
          <p className="canto-peca mt-2 w-fit border border-dashed border-traco py-1 pr-3.5 pl-2.5 text-[0.9375rem] leading-none font-semibold text-tinta-suave">
            Convite enviado, falta aceitar
          </p>
        )}
        {canManage && onlyOne && (
          <p className="mt-1.5 text-[0.9375rem] text-pretty text-tinta-suave">
            É a única pessoa neste papel, que é obrigatório. Para trocar, inclua outra antes.
          </p>
        )}
      </div>
      {canManage && !onlyOne && (
        <div className="flex flex-wrap items-center gap-3">
          <RoleSelect
            aria-label={`Papel de ${member.name}`}
            value={member.role}
            disabled={changeRole.isPending}
            onChange={(event) => onRoleChange(event.target.value as ProjectRole)}
          />
          {!isSelf && (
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
    <SheetRow className="pt-10 md:pt-14">
      <form
        noValidate
        aria-labelledby="convidar"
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
        <h2 id="convidar" className="text-2xl">
          Convidar para a equipe
        </h2>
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
    </SheetRow>
  );
}
