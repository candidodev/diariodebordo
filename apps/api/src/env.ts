import { randomBytes } from 'node:crypto';
import { z } from 'zod';

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().default(3333),
    /** `postgres://...` ou, sem Docker, `pglite:<pasta>`: o mesmo Postgres rodando dentro do Node. */
    DATABASE_URL: z.string().default('pglite:./.dados/banco'),
    /** Endereço do site. Entra nos links dos e-mails e na lista de origens do CORS. */
    APP_URL: z.url().default('http://localhost:5173'),
    /** Outras origens autorizadas, separadas por vírgula. */
    CORS_ORIGINS: z
      .string()
      .default('')
      .transform((value) =>
        value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean),
      ),
    JWT_SECRET: z.string().min(32).optional(),
    /** Sem SMTP, os e-mails viram arquivos em .dados/emails. */
    SMTP_URL: z.string().optional(),
    MAIL_FROM: z.string().default('Diário de Bordo <nao-responda@localhost>'),
    /** Quantos proxies existem na frente da API. Necessário para o limite por IP funcionar. */
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
  })
  .superRefine((env, context) => {
    if (env.NODE_ENV !== 'production') return;
    const require = (ok: boolean, name: string, message: string) => {
      if (!ok) context.addIssue({ code: 'custom', path: [name], message });
    };
    require(Boolean(
      env.JWT_SECRET,
    ), 'JWT_SECRET', 'é obrigatório em produção (mínimo de 32 caracteres)');
    require(Boolean(env.SMTP_URL), 'SMTP_URL', 'é obrigatório em produção');
    require(!env.DATABASE_URL.startsWith(
      'pglite:',
    ), 'DATABASE_URL', 'precisa ser um PostgreSQL em produção');
    require(env.APP_URL.startsWith(
      'https://',
    ), 'APP_URL', 'precisa usar https em produção (RNF05)');
  });

export type Env = Omit<z.output<typeof schema>, 'JWT_SECRET'> & { JWT_SECRET: string };

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Configuração inválida. Confira o arquivo .env:\n${problems}`);
  }
  // Fora de produção, um segredo novo por execução: nada de chave padrão no código.
  // Reiniciar a API não derruba ninguém, porque a sessão fica no refresh token.
  const JWT_SECRET = result.data.JWT_SECRET ?? randomBytes(32).toString('hex');
  return { ...result.data, JWT_SECRET };
}
