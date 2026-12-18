import type { ChangeRoleInput, InviteMemberInput } from '@diario/shared';
import type { RouteInput } from '../../http/route.ts';
import type { MembersService } from './members.service.ts';

type Input<Params = unknown, Body = unknown> = RouteInput<Params, unknown, Body>;
interface MemberParams {
  userId: string;
}
interface ProjectParams {
  projectId: string;
}

export function createMembersController(service: MembersService) {
  return {
    list: ({ access }: Input) => service.list(access),
    invite: ({ access, body }: Input<unknown, InviteMemberInput>) => service.invite(access, body),
    changeRole: ({ access, params, body }: Input<MemberParams, ChangeRoleInput>) =>
      service.changeRole(access, params.userId, body.role),
    remove: ({ access, params }: Input<MemberParams>) => service.remove(access, params.userId),
    listInvitations: ({ user }: Input) => service.listInvitations(user),
    accept: ({ user, params }: Input<ProjectParams>) =>
      service.answerInvitation(user, params.projectId, 'accept'),
    decline: ({ user, params }: Input<ProjectParams>) =>
      service.answerInvitation(user, params.projectId, 'decline'),
  };
}

export type MembersController = ReturnType<typeof createMembersController>;
