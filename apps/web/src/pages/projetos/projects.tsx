import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { ROLE_LABELS, nextStep } from '@diario/shared';
import type { Invitation, Project } from '@diario/shared';
import { cn } from 'cn';
import { Notebook } from '@/components/notebook';
import { EmptyState, LoadError, Loading } from '@/components/states';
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

  return (
    <div className="grid gap-10">
      <title>Projetos | Diário de Bordo</title>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">Projetos</h1>
        <Button asChild>
          <Link to="/projetos/novo">
            <Plus aria-hidden />
            Novo projeto
          </Link>
        </Button>
      </div>

      {invitations.data.length > 0 && (
        <section aria-labelledby="convites" className="grid gap-4">
          <h2 id="convites" className="text-2xl">
            Convites para você
          </h2>
          <ul className="grid gap-3">
            {invitations.data.map((invitation) => (
              <InvitationItem key={invitation.projectId} invitation={invitation} />
            ))}
          </ul>
        </section>
      )}

      {open.length > 0 && <ProjectList projects={open} />}
      {projects.data.length === 0 && invitations.data.length === 0 && (
        <EmptyState title="Seu primeiro caderno começa aqui">
          <p>
            Crie um projeto para registrar uma pesquisa. Se alguém já criou, peça um convite para{' '}
            <strong className="wrap-anywhere">{user.email}</strong> e ele aparece nesta página.
          </p>
          <Button asChild>
            <Link to="/projetos/novo">Criar projeto</Link>
          </Button>
        </EmptyState>
      )}

      {archived.length > 0 && (
        <details className="group">
          <summary className="w-fit cursor-pointer rounded-sm font-semibold text-caneta">
            Arquivados ({archived.length})
          </summary>
          <div className="pt-4">
            <ProjectList projects={archived} />
          </div>
        </details>
      )}
    </div>
  );
}

function ProjectList({ projects }: { projects: Project[] }) {
  return (
    <ul className="grid gap-3">
      {projects.map((project) => {
        const step = nextStep(project, project.viewer);
        return (
          <li
            key={project.id}
            className="canto-folha relative flex items-start gap-4 border bg-folha p-4 transition-colors hover:border-caneta sm:gap-6 sm:p-5"
          >
            <Notebook title={project.title} code={project.code} status={project.status} />
            <div className="grid min-w-0 flex-1 gap-2">
              <h2 className="text-xl break-words">
                {/* O link cobre o cartão inteiro, mas o leitor de tela ouve só o título. */}
                <Link
                  to={`/projetos/${project.id}`}
                  className="after:absolute after:inset-0 after:rounded-[inherit]"
                >
                  {project.title}
                </Link>
              </h2>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-tinta-suave">
                <StatusTag status={project.status} />
                <span className="wrap-anywhere">{project.code}</span>
                <span>Seu papel: {ROLE_LABELS[project.viewer.role].short.toLowerCase()}</span>
              </div>
              {step && (
                <p>
                  <span
                    className={cn(step.canAct ? 'marca-texto font-semibold' : 'text-tinta-suave')}
                  >
                    {step.text}
                  </span>
                </p>
              )}
            </div>
          </li>
        );
      })}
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
    <li className="canto-folha flex flex-wrap items-center justify-between gap-4 border-l-8 border-marca bg-folha p-5">
      <p className="max-w-prose text-lg">
        {invitedBy ? <strong>{invitedBy}</strong> : 'Alguém'} convidou você para{' '}
        <strong>{projectTitle}</strong> ({projectCode}) como {ROLE_LABELS[role].long.toLowerCase()}.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button disabled={answer.isPending} onClick={() => respond('accept')}>
          Aceitar convite
        </Button>
        <Button variant="outline" disabled={answer.isPending} onClick={() => respond('decline')}>
          Recusar
        </Button>
      </div>
    </li>
  );
}
