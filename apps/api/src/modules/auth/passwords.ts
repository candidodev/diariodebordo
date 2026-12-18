import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(argon2);

/** Argon2id com os parâmetros mínimos recomendados pela OWASP (19 MiB, 2 passagens). */
const PARAMS = { memory: 19_456, passes: 2, parallelism: 1 } as const;
const KEY_LENGTH = 32;

const base64 = (bytes: Buffer) => bytes.toString('base64').replace(/=+$/, '');

/** "maçã" pode chegar em duas formas Unicode, conforme o teclado. Normalizar evita senha "errada". */
const prepare = (password: string) => password.normalize('NFKC');

/** Formato PHC, que qualquer biblioteca de Argon2 sabe ler: `$argon2id$v=19$m=..,t=..,p=..$sal$hash`. */
export async function hashPassword(password: string): Promise<string> {
  const nonce = randomBytes(16);
  const key = await derive('argon2id', {
    message: prepare(password),
    nonce,
    tagLength: KEY_LENGTH,
    ...PARAMS,
  });
  const { memory, passes, parallelism } = PARAMS;
  return `$argon2id$v=19$m=${memory},t=${passes},p=${parallelism}$${base64(nonce)}$${base64(key)}`;
}

const PHC = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/;

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const match = PHC.exec(stored);
  if (!match) throw new Error('Hash de senha em formato desconhecido.');
  const [, memory, passes, parallelism, nonce = '', expected = ''] = match;
  const expectedKey = Buffer.from(expected, 'base64');
  const key = await derive('argon2id', {
    message: prepare(password),
    nonce: Buffer.from(nonce, 'base64'),
    tagLength: expectedKey.length,
    memory: Number(memory),
    passes: Number(passes),
    parallelism: Number(parallelism),
  });
  return timingSafeEqual(key, expectedKey);
}
