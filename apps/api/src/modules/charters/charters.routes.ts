import {
  charterRevisionQuerySchema,
  charterRevisionSchema,
  charterVersionListSchema,
  charterVersionSchema,
  projectParamsSchema,
  saveCharterSchema,
} from '@diario/shared';
import { route } from '../../http/route.ts';
import type { RouteGroup } from '../../http/route.ts';
import type { ChartersController } from './charters.controller.ts';

const CHANGED = 'O texto mudou desde a revisão informada, ou o projeto está arquivado.';

export function chartersRoutes(controller: ChartersController): RouteGroup {
  return {
    tag: 'Termo de abertura',
    basePath: '/projects/:projectId/charter',
    routes: [
      route({
        method: 'get',
        path: '/',
        summary: 'Todas as versões, da mais nova para a mais antiga (RF06)',
        access: 'project',
        params: projectParamsSchema,
        response: charterVersionListSchema,
        handler: controller.list,
      }),
      route({
        method: 'put',
        path: '/pending',
        summary: 'Grava o texto pendente, criando a próxima versão se preciso (RF05, RF06)',
        access: 'project',
        params: projectParamsSchema,
        body: saveCharterSchema,
        response: charterVersionSchema,
        errors: { 409: CHANGED },
        handler: controller.save,
      }),
      route({
        method: 'post',
        path: '/pending/submit',
        summary: 'Envia o texto pendente para a orientação aprovar',
        access: 'project',
        params: projectParamsSchema,
        body: charterRevisionSchema,
        response: charterVersionSchema,
        errors: { 409: CHANGED },
        handler: controller.submit,
      }),
      route({
        method: 'post',
        path: '/pending/approve',
        summary: 'Aprova o texto pendente (RN03)',
        access: 'project',
        params: projectParamsSchema,
        body: charterRevisionSchema,
        response: charterVersionSchema,
        errors: { 403: 'Só a orientação aprova.', 409: CHANGED },
        handler: controller.approve,
      }),
      route({
        method: 'delete',
        path: '/pending',
        summary: 'Descarta uma revisão que ainda não foi aprovada',
        access: 'project',
        params: projectParamsSchema,
        query: charterRevisionQuerySchema,
        errors: { 403: 'Só quem começou a revisão ou a orientação.', 409: CHANGED },
        handler: controller.discard,
      }),
    ],
  };
}
