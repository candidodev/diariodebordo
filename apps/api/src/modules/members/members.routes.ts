import {
  changeRoleSchema,
  invitationListSchema,
  inviteMemberSchema,
  memberListSchema,
  memberParamsSchema,
  projectParamsSchema,
} from '@diario/shared';
import { route } from '../../http/route.ts';
import type { RouteGroup } from '../../http/route.ts';
import type { MembersController } from './members.controller.ts';

const MANAGE_ERRORS = {
  403: 'Sem permissão para gerenciar a equipe nesta fase.',
  409: 'A mudança deixaria o projeto sem a equipe mínima (RN02).',
};

export function membersRoutes(controller: MembersController): RouteGroup[] {
  return [
    {
      tag: 'Equipe',
      basePath: '/projects/:projectId/members',
      routes: [
        route({
          method: 'get',
          path: '/',
          summary: 'Pessoas da equipe e convites pendentes',
          access: 'project',
          params: projectParamsSchema,
          response: memberListSchema,
          handler: controller.list,
        }),
        route({
          method: 'post',
          path: '/',
          summary: 'Convida alguém que já tem conta (RF03)',
          access: 'project',
          params: projectParamsSchema,
          body: inviteMemberSchema,
          status: 201,
          response: memberListSchema,
          errors: {
            ...MANAGE_ERRORS,
            404: 'Ninguém usa este e-mail, ou você não faz parte do projeto.',
            409: 'A pessoa já está na equipe ou já foi convidada.',
          },
          handler: controller.invite,
        }),
        route({
          method: 'patch',
          path: '/:userId',
          summary: 'Troca o papel de alguém (RF03, RN02)',
          access: 'project',
          params: memberParamsSchema,
          body: changeRoleSchema,
          response: memberListSchema,
          errors: MANAGE_ERRORS,
          handler: controller.changeRole,
        }),
        route({
          method: 'delete',
          path: '/:userId',
          summary: 'Remove alguém ou cancela um convite (RN02)',
          access: 'project',
          params: memberParamsSchema,
          response: memberListSchema,
          errors: MANAGE_ERRORS,
          handler: controller.remove,
        }),
      ],
    },
    {
      tag: 'Convites',
      basePath: '/invitations',
      routes: [
        route({
          method: 'get',
          path: '/',
          summary: 'Convites que a pessoa ainda não respondeu',
          access: 'user',
          response: invitationListSchema,
          handler: controller.listInvitations,
        }),
        route({
          method: 'post',
          path: '/:projectId/accept',
          summary: 'Aceita o convite',
          access: 'user',
          params: projectParamsSchema,
          errors: { 404: 'Este convite não existe mais.' },
          handler: controller.accept,
        }),
        route({
          method: 'post',
          path: '/:projectId/decline',
          summary: 'Recusa o convite',
          access: 'user',
          params: projectParamsSchema,
          errors: { 404: 'Este convite não existe mais.' },
          handler: controller.decline,
        }),
      ],
    },
  ];
}
