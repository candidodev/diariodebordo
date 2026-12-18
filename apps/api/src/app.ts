import cookieParser from 'cookie-parser';
import cors from 'cors';
import { sql } from 'drizzle-orm';
import express from 'express';
import type { Express } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import type { Database } from './db/client.ts';
import type { Env } from './env.ts';
import { createAuthenticate } from './http/authenticate.ts';
import { errorHandler, routeNotFound } from './http/error-handler.ts';
import { buildOpenApiDocument } from './http/openapi.ts';
import { createRequireProject } from './http/project-access.ts';
import type { RateLimits } from './http/rate-limit.ts';
import { createRequestLog } from './http/request-log.ts';
import { buildRouter } from './http/route.ts';
import type { Logger } from './logger.ts';
import type { Mailer } from './mail/mailer.ts';
import { createAuthController } from './modules/auth/auth.controller.ts';
import { authRoutes } from './modules/auth/auth.routes.ts';
import { createAuthService } from './modules/auth/auth.service.ts';
import { createAccessTokens } from './modules/auth/tokens.ts';
import { createChartersController } from './modules/charters/charters.controller.ts';
import { chartersRoutes } from './modules/charters/charters.routes.ts';
import { createChartersService } from './modules/charters/charters.service.ts';
import { createMembersController } from './modules/members/members.controller.ts';
import { membersRoutes } from './modules/members/members.routes.ts';
import { createMembersService } from './modules/members/members.service.ts';
import { createProjectsController } from './modules/projects/projects.controller.ts';
import { projectsRoutes } from './modules/projects/projects.routes.ts';
import { createProjectsService } from './modules/projects/projects.service.ts';

const API_BASE = '/api';

export interface AppDependencies {
  env: Env;
  db: Database;
  mailer: Mailer;
  logger: Logger;
  limits: RateLimits;
}

export function createApp({ env, db, mailer, logger, limits }: AppDependencies): Express {
  const appUrl = env.APP_URL.replace(/\/$/, '');
  const accessTokens = createAccessTokens(env.JWT_SECRET);

  const authService = createAuthService({ db, accessTokens, mailer, appUrl });
  const authController = createAuthController(authService, {
    cookiePath: `${API_BASE}/auth`,
    secure: env.NODE_ENV === 'production',
  });
  const routes = [
    authRoutes(authController, limits),
    projectsRoutes(createProjectsController(createProjectsService({ db }))),
    ...membersRoutes(createMembersController(createMembersService({ db, mailer, appUrl }))),
    chartersRoutes(createChartersController(createChartersService({ db, mailer, appUrl }))),
  ];

  const app = express();
  app.set('trust proxy', env.TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: [appUrl, ...env.CORS_ORIGINS], credentials: true }));
  app.use(createRequestLog(logger, `${API_BASE}/health`));

  const documentation = buildOpenApiDocument(routes, API_BASE);
  app.get('/api-docs.json', (_req, res) => {
    res.json(documentation);
  });
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(documentation));

  app.get(`${API_BASE}/health`, async (_req, res) => {
    await db.execute(sql`SELECT 1`);
    res.json({ status: 'ok' });
  });

  app.use(API_BASE, limits.general, express.json({ limit: '256kb' }), cookieParser());
  app.use(
    API_BASE,
    buildRouter(routes, {
      authenticate: createAuthenticate(accessTokens, authService.findUser),
      requireProject: createRequireProject(db),
    }),
  );

  app.use(routeNotFound);
  app.use(errorHandler(logger));
  return app;
}
