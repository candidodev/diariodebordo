import { createApp } from './app.ts';
import { connect } from './db/client.ts';
import { loadEnv } from './env.ts';
import { createRateLimits } from './http/rate-limit.ts';
import { createLogger } from './logger.ts';
import { createMailer } from './mail/mailer.ts';

const env = loadEnv();
const logger = createLogger(env);
const connection = await connect(env.DATABASE_URL);
// Em produção a migração é um passo separado do deploy: npm run db:migrate.
if (env.NODE_ENV !== 'production') await connection.migrate();

const app = createApp({
  env,
  db: connection.db,
  mailer: createMailer(env, logger),
  logger,
  limits: createRateLimits(),
});

const server = app.listen(env.PORT, (error) => {
  if (error) throw error;
  logger.info(`API em http://localhost:${env.PORT}/api e documentação em /api-docs`);
});

let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  server.close();
  server.closeIdleConnections();
  await connection.close();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
