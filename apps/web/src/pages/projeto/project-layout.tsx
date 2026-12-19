import { useQuery } from '@tanstack/react-query';
import { ChevronLeft } from 'lucide-react';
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
    <div className="grid grid-cols-1 gap-7 sm:gap-9">
      <header className="grid justify-items-start gap-4">
        <Link
          to="/projetos"
          className="-ml-1 inline-flex items-center gap-1 rounded-sm font-semibold text-caneta underline-offset-4 hover:text-caneta-forte hover:underline"
        >
          <ChevronLeft aria-hidden className="size-4.5" strokeWidth={2.5} />
          Projetos
        </Link>
        <h1 className="letra-titulo wrap-break-word">{project.data.title}</h1>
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
        {/* A divisória aberta se emenda na folha; as outras ficam um tom atrás. */}
        <nav
          aria-label="Partes do projeto"
          className="relative z-10 -mb-px flex gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
        >
          {TABS.map(({ to, label, longer, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'shrink-0 rounded-tl-[3px] rounded-tr-2xl border px-3.5 py-3 font-semibold whitespace-nowrap -outline-offset-3 sm:pr-7 sm:pl-5',
                  isActive
                    ? 'border-pauta border-b-folha bg-folha text-tinta'
                    : 'border-transparent border-b-pauta bg-pauta/60 text-tinta-suave hover:bg-pauta hover:text-tinta',
                )
              }
            >
              {label}
              {longer && <span className="max-sm:hidden">{longer}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="folha linha-margem overflow-clip">
          <Outlet context={project.data satisfies Project} />
        </div>
      </div>
    </div>
  );
}

export const useProject = () => useOutletContext<Project>();
