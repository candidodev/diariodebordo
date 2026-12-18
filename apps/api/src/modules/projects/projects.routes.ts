import {
  changeStatusSchema,
  createProjectSchema,
  eventQuerySchema,
  projectEventPageSchema,
  projectListSchema,
  projectParamsSchema,
  projectSchema,
  updateProjectSchema,
} from '@diario/shared';
import { route } from '../../http/route.ts';
import type { RouteGroup } from '../../http/route.ts';
import type { ProjectsController } from './projects.controller.ts';

export function projectsRoutes(controller: ProjectsController): RouteGroup {
  return {
    tag: 'Projetos',
    basePath: '/projects',
    routes: [
      route({
        method: 'get',
        path: '/',
        summary: 'Projetos em que a pessoa tem vínculo aceito',
        access: 'user',
        response: projectListSchema,
        handler: controller.list,
      }),
      route({
        method: 'post',
        path: '/',
        summary: 'Cria um projeto em rascunho (RF02)',
        access: 'user',
        body: createProjectSchema,
        status: 201,
        response: projectSchema,
        errors: { 409: 'O código já está em uso.' },
        handler: controller.create,
      }),
      route({
        method: 'get',
        path: '/:projectId',
        summary: 'Dados de um projeto',
        access: 'project',
        params: projectParamsSchema,
        response: projectSchema,
        handler: controller.get,
      }),
      route({
        method: 'patch',
        path: '/:projectId',
        summary: 'Corrige título e código',
        access: 'project',
        params: projectParamsSchema,
        body: updateProjectSchema,
        response: projectSchema,
        errors: { 403: 'Sem permissão nesta fase.', 409: 'O código já está em uso.' },
        handler: controller.update,
      }),
      route({
        method: 'post',
        path: '/:projectId/status',
        summary: 'Muda o estado do projeto (RF04, RN01)',
        access: 'project',
        params: projectParamsSchema,
        body: changeStatusSchema,
        response: projectSchema,
        errors: {
          403: 'Só a orientação muda o estado.',
          409: 'Falta a equipe mínima, ou a mudança não é possível a partir do estado atual.',
        },
        handler: controller.changeStatus,
      }),
      route({
        method: 'get',
        path: '/:projectId/events',
        summary: 'Histórico: quem fez o quê e quando (RNF01)',
        access: 'project',
        params: projectParamsSchema,
        query: eventQuerySchema,
        response: projectEventPageSchema,
        handler: controller.listEvents,
      }),
    ],
  };
}
