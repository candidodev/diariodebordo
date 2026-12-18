import { useQuery } from '@tanstack/react-query';
import { Link, NavLink, Outlet, useOutletContext, useParams } from 'react-router';
import { canManageTeam } from '@diario/shared';
import type { Project } from '@diario/shared';
import { cn } from 'cn';
import { LoadError, Loading } from '@/components/states';
import { StatusTag } from '@/components/status-tag';
import { projectQuery } from '@/lib/queries';

const TABS = [
  { to: '.', label: 'Visão geral', end: true },
  { to: 'equipe', label: 'Equipe', end: false },
  // No celular cabe só "Termo".
  { to: 'termo', label: 'Termo', longer: ' de abertura', end: false },
];

/** Cabeçalho do projeto e as abas, que funcionam como as divisórias de um caderno. */
export function ProjectLayout() {
  const { projectId = '' } = useParams();
  const project = useQuery(projectQuery(projectId));

  if (project.isPending) return <Loading />;
  if (project.isError) return <LoadError error={project.error} retry={project.refetch} />;

  return (
    // `grid-cols-1` limita a coluna à tela: sem isso as abas empurram a folha para fora no celular.
    <div className="grid grid-cols-1 gap-7">
      <header className="grid justify-items-start gap-3">
        <h1 className="max-w-3xl text-3xl break-words sm:text-4xl">{project.data.title}</h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-lg text-tinta-suave">
          <StatusTag status={project.data.status} />
          <span className="wrap-anywhere">{project.data.code}</span>
          {canManageTeam(project.data.viewer, project.data.status) && (
            <Link to="dados" className="text-base text-caneta underline underline-offset-4">
              Mudar título ou código
            </Link>
          )}
        </div>
      </header>
      <div>
        <nav
          aria-label="Partes do projeto"
          className="relative z-10 -mb-px flex overflow-x-auto overflow-y-hidden pl-1 sm:pl-6"
        >
          {TABS.map(({ to, label, longer, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'shrink-0 rounded-t-lg border border-transparent px-3.5 py-3 font-semibold whitespace-nowrap -outline-offset-3 sm:px-5',
                  isActive
                    ? 'border-pauta border-b-folha bg-folha text-tinta'
                    : 'text-caneta hover:text-caneta-forte hover:underline',
                )
              }
            >
              {label}
              {longer && <span className="max-sm:hidden">{longer}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="canto-folha border bg-folha px-5 py-7 sm:p-10">
          <Outlet context={project.data satisfies Project} />
        </div>
      </div>
    </div>
  );
}

export const useProject = () => useOutletContext<Project>();
