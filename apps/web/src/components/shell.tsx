import { LogOut } from 'lucide-react';
import { Link, Outlet, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { LogoMark } from '@/components/brand/logo';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { messageOf } from '@/lib/forms';
import { projectQuery } from '@/lib/queries';
import { useUser } from '@/lib/session';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((part) => part.length > 2)
    .map((part) => part.charAt(0))
    .filter((_, index, all) => index === 0 || index === all.length - 1)
    .join('')
    .toUpperCase() || name.charAt(0).toUpperCase();

/**
 * O sistema aberto é o caderno aberto: lombada à esquerda, folha à direita.
 * Dentro de um projeto, a lombada mostra o código dele, como em um caderno na estante.
 * No celular a lombada vai para o topo, como em um bloco de notas.
 */
export function Shell() {
  const { projectId } = useParams();
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[5rem_1fr]">
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-md bg-folha px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Ir para o conteúdo
      </a>
      <header className="sticky top-0 z-20 flex items-center gap-4 bg-lombada px-4 py-2.5 text-folha md:h-dvh md:flex-col md:px-0 md:py-5">
        <Link
          to="/projetos"
          className="rounded-sm focus-visible:outline-marca"
          aria-label="Diário de Bordo, ver projetos"
        >
          <LogoMark tone="negative" className="size-9 md:size-11" />
        </Link>
        <div className="flex min-w-0 flex-1 items-center md:[writing-mode:vertical-rl]">
          {projectId ? <SpineCode projectId={projectId} /> : <SpineTitle>Projetos</SpineTitle>}
        </div>
        <AccountMenu />
      </header>
      <main id="conteudo" className="min-w-0 px-4 pt-6 pb-20 sm:px-8 md:px-12 md:pt-12 lg:px-16">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function SpineTitle({ children }: { children: string }) {
  return <span className="truncate font-titulo font-semibold tracking-wide">{children}</span>;
}

function SpineCode({ projectId }: { projectId: string }) {
  const { data } = useQuery(projectQuery(projectId));
  return data ? <SpineTitle>{data.code}</SpineTitle> : null;
}

function AccountMenu() {
  const { user, signOut } = useUser();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="grid size-11 cursor-pointer place-items-center rounded-full bg-capa font-semibold hover:bg-folha hover:text-lombada focus-visible:outline-marca">
        <span>
          {initials(user.name)}
          <span className="sr-only">, conta de {user.name}</span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" collisionPadding={10} className="max-w-72">
        <DropdownMenuLabel className="grid px-3 py-2 text-base font-normal">
          <strong className="font-semibold">{user.name}</strong>
          <span className="wrap-anywhere text-tinta-suave">{user.email}</span>
          <span className="text-tinta-suave">{user.institution}</span>
        </DropdownMenuLabel>
        <DropdownMenuItem
          onSelect={() => {
            signOut().catch((error: unknown) => toast.error(messageOf(error)));
          }}
        >
          <LogOut aria-hidden />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
