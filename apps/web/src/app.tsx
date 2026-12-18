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
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { ApiError } from '@/lib/api';
import { SessionProvider, useSession } from '@/lib/session';
import { ForgotPassword } from '@/pages/acesso/forgot-password';
import { ResetPassword } from '@/pages/acesso/reset-password';
import { SignIn } from '@/pages/acesso/sign-in';
import { SignUp } from '@/pages/acesso/sign-up';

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

function GuestOnly() {
  const { user } = useSession();
  const location = useLocation();
  if (user === undefined) return <Opening />;
  if (!user) return <Outlet />;
  const from: Location | undefined = location.state?.from;
  return <Navigate to={from ?? '/projetos'} replace />;
}

function Message({ title, children }: { title: string; children: string }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center justify-items-start gap-5 px-6">
      <title>{`${title} | Diário de Bordo`}</title>
      <LogoMark className="size-14" />
      <h1 className="text-3xl">{title}</h1>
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
