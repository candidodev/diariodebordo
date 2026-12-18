import type { RequestHandler } from 'express';
import type { ProjectStatus, User, Viewer } from '@diario/shared';
import { projectParamsSchema } from '@diario/shared';
import type { Database } from '../db/client.ts';
import { findAccess } from '../modules/projects/projects.repository.ts';
import { notFound } from './errors.ts';

/**
 * Prova de que a pessoa tem vínculo aceito no projeto (RNF05).
 * Os serviços de projeto só aceitam este objeto, então não há como chamá-los sem passar pela conferência.
 */
export interface ProjectAccess {
  project: {
    id: string;
    title: string;
    code: string;
    status: ProjectStatus;
    createdBy: string;
    createdAt: Date;
  };
  user: User;
  viewer: Viewer;
}

export function createRequireProject(db: Database): RequestHandler {
  return async (req, res, next) => {
    const params = projectParamsSchema.pick({ projectId: true }).safeParse(req.params);
    const user: User = res.locals['user'];
    const found = params.success ? await findAccess(db, params.data.projectId, user.id) : undefined;
    // 404, e não 403: quem é de fora não fica sabendo nem que o projeto existe.
    if (!found) throw notFound('Projeto não encontrado.');
    const { role, ...project } = found;
    const access: ProjectAccess = {
      project,
      user,
      viewer: { role, isCreator: project.createdBy === user.id },
    };
    res.locals['access'] = access;
    next();
  };
}
