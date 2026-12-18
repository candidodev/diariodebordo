import { loadEnv } from '../env.ts';
import { createLogger } from '../logger.ts';
import { connect } from './client.ts';

const env = loadEnv();
const logger = createLogger(env);
const connection = await connect(env.DATABASE_URL);
try {
  await connection.migrate();
  logger.info('Banco atualizado.');
} finally {
  await connection.close();
}
