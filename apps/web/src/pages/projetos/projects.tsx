import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { ROLE_LABELS, nextStep } from '@diario/shared';
import type { Invitation, Project, ProjectRole } from '@diario/shared';
import { cn } from 'cn';
import { Notebook } from '@/components/notebook';
import { EmptyShelf, LoadError, Loading } from '@/components/states';
import { StatusTag } from '@/components/status-tag';
import { Button } from '@/components/ui/button';
import { announce } from '@/lib/announce';
import { invitationsQuery, projectsQuery, useAnswerInvitation } from '@/lib/queries';
import { useUser } from '@/lib/session';

export function Projects() {
  const { user } = useUser();
  const projects = useQuery(projectsQuery);
  const invitations = useQuery(invitationsQuery);

  if (projects.isPending || invitations.isPending) return <Loading />;
  if (projects.isError) return <LoadError error={projects.error} retry={projects.refetch} />;
  if (invitations.isError) {
    return <LoadError error={invitations.error} retry={invitations.refetch} />;
  }

  const open = projects.data.filter((project) => project.status !== 'archived');
  const archived = projects.data.filter((project) => project.status === 'archived');
  const empty = projects.data.length === 0 && invitations.data.length === 0;

  return (
    <div className="grid gap-10 sm:gap-12">
      <title>Projetos | Diário de Bordo</title>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="letra-titulo">Projetos</h1>
        {!empty && (
          <Button asChild>
            <Link to="/projetos/novo">
              <Plus aria-hidden />
              Novo projeto
            </Link>
          </Button>
        )}
      </div>

      {invitations.data.length > 0 && (
        <section aria-labelledby="convites" className="grid gap-4">
          <h2 id="convites" className="text-2xl">
            Convites para você
          </h2>
          <ul className="grid gap-4">
            {invitations.data.map((invitation) => (
              <InvitationItem key={invitation.projectId} invitation={invitation} />
            ))}
          </ul>
        </section>
      )}

      {open.length > 0 && <Shelf projects={open} />}
      {empty && (
        <EmptyShelf title="Seu primeiro caderno começa aqui">
          <p>
            Crie um projeto para registrar uma pesquisa. Se alguém já criou, peça um convite para{' '}
            <strong className="wrap-anywhere">{user.email}</strong> e ele aparece nesta página.
          </p>
          <Button asChild>
            <Link to="/projetos/novo">Criar projeto</Link>
          </Button>
        </EmptyShelf>
      )}

      {archived.length > 0 && (
        <details className="group">
          <summary className="w-fit cursor-pointer rounded-sm font-semibold text-caneta">
            Arquivados ({archived.length})
          </summary>
          <div className="pt-6">
            <Shelf projects={archived} />
          </div>
        </details>
      )}
    </div>
  );
}

/** Na pessoa de quem lê, e sem supor o gênero: "você orienta", e não "orientador(a)". */
const ROLE_VERBS: Record<ProjectRole, string> = {
  student_researcher: 'Você pesquisa',
  advisor: 'Você orienta',
  co_advisor: 'Você coorienta',
};

/** A estante: um caderno por projeto, e primeiro os que esperam por quem está olhando. */
function Shelf({ projects }: { projects: Project[] }) {
  // Quem tem o mesmo papel em tudo não precisa ler isso em cada caderno.
  const mixedRoles = new Set(projects.map((project) => project.viewer.role)).size > 1;
  const items = projects
    .map((project) => ({ project, step: nextStep(project, project.viewer) }))
    .sort((a, b) => Number(b.step?.canAct ?? false) - Number(a.step?.canAct ?? false));
  return (
    <ul
      className={cn(
        'grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3',
        items.length > 3 && 'xl:grid-cols-4',
      )}
    >
      {items.map(({ project, step }) => (
        <li key={project.id} className="grid content-start gap-4">
          <Notebook
            to={`/projetos/${project.id}`}
            title={project.title}
            code={project.code}
            status={project.status}
            flagged={step?.canAct}
          />
          <div className="grid justify-items-start gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <StatusTag status={project.status} />
              {mixedRoles && (
                <span className="text-tinta-suave">{ROLE_VERBS[project.viewer.role]}</span>
              )}
            </div>
            {step && (
              <p className={cn(step.canAct ? 'px-[0.3em]' : 'text-tinta-suave')}>
                {step.canAct ? (
                  <Link
                    to={`/projetos/${project.id}${step.target === 'ativar' ? '' : `/${step.target}`}`}
                    className="marca-texto font-semibold underline-offset-4 hover:underline"
                  >
                    {step.text}
                  </Link>
                ) : (
                  step.text
                )}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function InvitationItem({ invitation }: { invitation: Invitation }) {
  const navigate = useNavigate();
  const answer = useAnswerInvitation();
  const { projectId, projectTitle, projectCode, role, invitedBy } = invitation;

  const respond = async (choice: 'accept' | 'decline') => {
    const accepted = choice === 'accept';
    const done = await announce(
      answer.mutateAsync({ projectId, answer: choice }),
      accepted ? `Você entrou no projeto ${projectCode}` : 'Convite recusado',
    );
    if (done && accepted) await navigate(`/projetos/${projectId}`);
  };

  return (
    <li className="canto-folha grid items-center gap-x-9 border bg-folha p-5 sm:grid-cols-[9.5rem_1fr] sm:p-7">
      <Notebook
        title={projectTitle}
        code={projectCode}
        status="active"
        flagged
        className="max-sm:hidden"
      />
      <div className="grid gap-5">
        <p className="max-w-prose text-xl leading-snug text-pretty">
          {invitedBy ? <strong>{invitedBy}</strong> : 'Alguém'} convidou você para{' '}
          <strong>{projectTitle}</strong> <span className="whitespace-nowrap">({projectCode})</span>{' '}
          como {ROLE_LABELS[role].long.toLowerCase()}.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button disabled={answer.isPending} onClick={() => respond('accept')}>
            Aceitar convite
          </Button>
          <Button variant="outline" disabled={answer.isPending} onClick={() => respond('decline')}>
            Recusar
          </Button>
        </div>
      </div>
    </li>
  );
}
