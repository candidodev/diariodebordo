import { useQueryClient } from '@tanstack/react-query';
import { createContext, use, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { LoginInput, RegisterInput, ResetPasswordInput, User } from '@diario/shared';
import {
  api,
  closeSession,
  forgetSession,
  openSession,
  restoreSession,
  watchSessionLoss,
} from './api';

interface SessionContext {
  user: User;
  signOut: () => Promise<void>;
}
interface SessionState {
  /** `undefined` enquanto a sessão é recuperada; `null` sem login. */
  user: User | null | undefined;
  /** A pessoa clicou em "Sair", em vez de a sessão ter vencido. */
  signedOut: boolean;
  /** Acabou de entrar, e a capa ainda está abrindo. */
  opening: boolean;
  onOpen: () => void;
  signIn: (input: LoginInput) => Promise<void>;
  signUp: (input: RegisterInput) => Promise<void>;
  signOut: () => Promise<void>;
  /** Trocar a senha encerra a conta em todos os aparelhos, inclusive neste. */
  resetPassword: (input: ResetPasswordInput) => Promise<void>;
}

const Context = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>();
  const [signedOut, setSignedOut] = useState(false);
  const [opening, setOpening] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    watchSessionLoss(() => {
      setUser(null);
    });
    restoreSession().then(
      (session) => {
        setUser(session?.user ?? null);
      },
      () => {
        setUser(null);
      },
    );
  }, []);

  const enter = async (path: '/auth/login' | '/auth/register', input: object) => {
    const session = await openSession(path, input);
    // Em computador compartilhado, os dados de quem usou antes não podem aparecer.
    queryClient.clear();
    setSignedOut(false);
    setOpening(true);
    setUser(session.user);
  };

  const leave = () => {
    queryClient.clear();
    setSignedOut(true);
    setUser(null);
  };

  const state: SessionState = {
    user,
    signedOut,
    opening,
    onOpen: () => setOpening(false),
    signIn: (input) => enter('/auth/login', input),
    signUp: (input) => enter('/auth/register', input),
    signOut: async () => {
      await closeSession();
      leave();
    },
    resetPassword: async (input) => {
      await api('POST', '/auth/reset-password', input);
      forgetSession();
      leave();
    },
  };
  return <Context value={state}>{children}</Context>;
}

export function useSession(): SessionState {
  const state = use(Context);
  if (!state) throw new Error('useSession fora do SessionProvider.');
  return state;
}

/** Para páginas que só existem com login. */
export function useUser(): SessionContext {
  const { user, signOut } = useSession();
  if (!user) throw new Error('Página aberta sem sessão.');
  return { user, signOut };
}
