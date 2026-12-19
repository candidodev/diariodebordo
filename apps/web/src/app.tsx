import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Link,
  Navigate,
  Outlet,
  ScrollRestoration,
  createBrowserRouter,
  useLocation,
} from 'react-router';
import type { Location } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { LogoMark } from '@/components/brand/logo';
import { OpeningCover } from '@/components/cover-board';
import { Shell } from '@/components/shell';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { ApiError } from '@/lib/api';
import { SessionProvider, useSession } from '@/lib/session';
import { ForgotPassword } from '@/pages/acesso/forgot-password';
import { ResetPassword } from '@/pages/acesso/reset-password';
import { SignIn } from '@/pages/acesso/sign-in';
import { SignUp } from '@/pages/acesso/sign-up';
import { NewProject } from '@/pages/projetos/new-project';
import { Projects } from '@/pages/projetos/projects';
import { Charter } from '@/pages/projeto/charter';
import { CharterEdit } from '@/pages/projeto/charter-edit';
import { Overview } from '@/pages/projeto/overview';
import { ProjectData } from '@/pages/projeto/project-data';
import { ProjectLayout } from '@/pages/projeto/project-layout';
import { Team } from '@/pages/projeto/team';

/** Tela de abertura, enquanto a sessão é recuperada. */
function Opening() {
  return (
    <div
      role="status"
      aria-label="Abrindo o Diário de Bordo"
      className="grid min-h-dvh place-items-center"
    >
      <LogoMark className="size-16 animate-in delay-300 duration-500 fill-mode-backwards fade-in-0" />
    </div>
  );
}

function RequireSession() {
  const { user, signedOut } = useSession();
  const location = useLocation();
  if (user === undefined) return <Opening />;
  if (user) return <Outlet />;
  // Quem caiu aqui por um link volta para ele depois de entrar. Quem saiu por vontade própria, não:
  // em computador compartilhado, a próxima pessoa não deve cair na página da anterior.
  return <Navigate to="/entrar" replace state={signedOut ? null : { from: location }} />;
}

function GuestOnly() {
  const { user, opening } = useSession();
  const location = useLocation();
  if (user === undefined) return <Opening />;
  if (!user) return <Outlet />;
  const from: Location | undefined = location.state?.from;
  return (
    <>
      {/* Segura a capa na tela até a próxima página chegar. Sem isso ela pisca antes de abrir. */}
      {opening && <OpeningCover />}
      <Navigate to={from ?? '/projetos'} replace />
    </>
  );
}

function Message({ title, children }: { title: string; children: string }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center justify-items-start gap-5 px-6">
      <title>{`${title} | Diário de Bordo`}</title>
      <LogoMark className="size-14" />
      <h1 className="letra-titulo">{title}</h1>
      <p className="text-lg">{children}</p>
      <Button asChild>
        <Link to="/projetos" reloadDocument>
          Ir para os projetos
        </Link>
      </Button>
    </main>
  );
}

function Root() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}

const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: (
      <Message title="Esta página travou">
        Recarregue para tentar de novo. O que já estava gravado continua guardado.
      </Message>
    ),
    children: [
      { path: '/', element: <Navigate to="/projetos" replace /> },
      {
        element: <GuestOnly />,
        children: [
          { path: '/entrar', element: <SignIn /> },
          { path: '/criar-conta', element: <SignUp /> },
        ],
      },
      { path: '/esqueci-a-senha', element: <ForgotPassword /> },
      { path: '/redefinir-senha', element: <ResetPassword /> },
      {
        element: <RequireSession />,
        children: [
          {
            element: <Shell />,
            children: [
              { path: '/projetos', element: <Projects /> },
              { path: '/projetos/novo', element: <NewProject /> },
              {
                path: '/projetos/:projectId',
                element: <ProjectLayout />,
                children: [
                  { index: true, element: <Overview /> },
                  { path: 'dados', element: <ProjectData /> },
                  { path: 'equipe', element: <Team /> },
                  { path: 'termo', element: <Charter /> },
                  { path: 'termo/editar', element: <CharterEdit /> },
                ],
              },
            ],
          },
        ],
      },
      {
        path: '*',
        element: (
          <Message title="Página não encontrada">
            O endereço pode estar errado, ou a página mudou de lugar.
          </Message>
        ),
      },
    ],
  },
]);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      // Repetir não resolve "não encontrado" nem "sem permissão".
      retry: (count, error) =>
        count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <RouterProvider router={router} />
        <Toaster />
      </SessionProvider>
    </QueryClientProvider>
  );
}
