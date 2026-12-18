import type { ErrorBody, Session } from '@diario/shared';

/** Vazio quando o site e a API estão na mesma origem. */
const BASE_URL: string = import.meta.env['VITE_API_URL'] ?? '';

/** Erro com mensagem pronta para mostrar. `fields` traz a mensagem de cada campo do formulário. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string>;

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Fica só na memória: um script malicioso não o encontra no localStorage. */
let accessToken: string | null = null;
let restoring: Promise<Session | null> | null = null;
let onSessionLost: () => void = () => undefined;

export function watchSessionLoss(callback: () => void): void {
  onSessionLost = callback;
}

async function send(method: Method, path: string, body?: object): Promise<Response> {
  try {
    return await fetch(`${BASE_URL}/api${path}`, {
      method,
      credentials: 'include',
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
      ...(body && { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError(
      0,
      'offline',
      'Sem conexão com o servidor. Confira a internet e tente de novo.',
    );
  }
}

async function read<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const payload: unknown = await response.json().catch(() => null);
  if (response.ok) return payload as T;
  const error = (payload as ErrorBody | null)?.error;
  throw new ApiError(
    response.status,
    error?.code ?? 'unknown',
    error?.message ?? 'O servidor não respondeu como esperado. Tente de novo em instantes.',
    error?.fields,
  );
}

export async function api<T>(method: Method, path: string, body?: object): Promise<T> {
  let response = await send(method, path, body);
  if (response.status === 401 && !path.startsWith('/auth/')) {
    // O accessToken dura 15 minutos. Renova uma vez e repete o pedido.
    if (await restoreSession()) response = await send(method, path, body);
    else onSessionLost();
  }
  return read<T>(response);
}

/** Recupera a sessão pelo cookie. Chamadas simultâneas esperam a mesma renovação. */
export function restoreSession(): Promise<Session | null> {
  restoring ??= send('POST', '/auth/refresh')
    .then((response) => (response.status === 401 ? null : read<Session>(response)))
    .then(keepSession)
    .finally(() => {
      restoring = null;
    });
  return restoring;
}

function keepSession(session: Session | null): Session | null {
  accessToken = session?.accessToken ?? null;
  return session;
}

/** Cadastro e login: os dois devolvem uma sessão aberta. */
export async function openSession(
  path: '/auth/login' | '/auth/register',
  body: object,
): Promise<Session> {
  const session = await api<Session>('POST', path, body);
  keepSession(session);
  return session;
}

export async function closeSession(): Promise<void> {
  await api('POST', '/auth/logout');
  forgetSession();
}

/** Esquece a sessão só deste lado, quando o servidor já a encerrou. */
export function forgetSession(): void {
  keepSession(null);
}
