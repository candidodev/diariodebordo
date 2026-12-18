import { ROLE_LABELS, canManageTeam, rolesLeftEmpty } from '@diario/shared';
import type { InviteMemberInput, ProjectRole, ProjectStatus, User } from '@diario/shared';
import type { Database, Queryable } from '../../db/client.ts';
import { conflict, forbidden, invalidField, notFound } from '../../http/errors.ts';
import type { ProjectAccess } from '../../http/project-access.ts';
import type { Mailer } from '../../mail/mailer.ts';
import { findUserByEmail } from '../auth/auth.repository.ts';
import { recordEvent } from '../events/events.repository.ts';
import { lockProjectStatus } from '../projects/projects.repository.ts';
import * as repository from './members.repository.ts';

export type MembersService = ReturnType<typeof createMembersService>;

export function createMembersService(deps: { db: Database; mailer: Mailer; appUrl: string }) {
  const { db, mailer, appUrl } = deps;

  async function list(queryable: Queryable, project: ProjectAccess['project']) {
    const members = await repository.listMembers(queryable, project.id);
    return members.map((member) => ({
      ...member,
      isCreator: member.userId === project.createdBy,
    }));
  }

  /** Trava o projeto e confere a permissão com o estado atual dele, não com o da tela. */
  async function lockForManaging(tx: Queryable, access: ProjectAccess): Promise<ProjectStatus> {
    const status = await lockProjectStatus(tx, access.project.id);
    if (!canManageTeam(access.viewer, status)) {
      throw forbidden(
        'Só quem orienta gerencia a equipe. Quem criou o projeto também pode, enquanto ele é rascunho.',
      );
    }
    return status;
  }

  /** RN02, e devolve a pessoa afetada. */
  async function checkChange(
    tx: Queryable,
    access: ProjectAccess,
    status: ProjectStatus,
    userId: string,
    nextRole: ProjectRole | null,
  ) {
    const members = await repository.listMembers(tx, access.project.id);
    const member = members.find((candidate) => candidate.userId === userId);
    if (!member) throw notFound('Essa pessoa não está na equipe.');
    const [emptied] = rolesLeftEmpty(status, members, userId, nextRole);
    if (emptied) {
      const role = ROLE_LABELS[emptied].long.toLowerCase();
      throw conflict(
        'team_minimum',
        `O projeto ficaria sem ${role}. Inclua outra pessoa nesse papel antes.`,
      );
    }
    return member;
  }

  return {
    list: ({ project }: ProjectAccess) => list(db, project),

    async invite(access: ProjectAccess, { email, role }: InviteMemberInput) {
      const { project, user } = access;
      const { guest, members } = await db.transaction(async (tx) => {
        await lockForManaging(tx, access);
        const guest = await findUserByEmail(tx, email);
        if (!guest) {
          throw invalidField(
            404,
            'user_not_found',
            'email',
            'Ninguém usa este e-mail no Diário de Bordo. Peça para a pessoa criar a conta e convide de novo.',
          );
        }
        const current = await repository.listMembers(tx, project.id);
        const existing = current.find((member) => member.userId === guest.id);
        if (existing) {
          throw invalidField(
            409,
            'already_member',
            'email',
            existing.status === 'pending'
              ? 'Essa pessoa já recebeu o convite e ainda não respondeu.'
              : 'Essa pessoa já está na equipe.',
          );
        }
        await repository.insertMember(tx, {
          projectId: project.id,
          userId: guest.id,
          role,
          invitedBy: user.id,
        });
        await recordEvent(tx, {
          projectId: project.id,
          actorId: user.id,
          type: 'member.invited',
          details: { userId: guest.id, name: guest.name, role },
        });
        return { guest, members: await list(tx, project) };
      });
      mailer.send({
        to: guest.email,
        subject: `Convite para o projeto ${project.title}`,
        paragraphs: [
          `Olá, ${guest.name}.`,
          `${user.name} convidou você para participar do projeto "${project.title}" como ${ROLE_LABELS[role].long.toLowerCase()}.`,
        ],
        action: { label: 'Ver o convite', url: `${appUrl}/projetos` },
      });
      return members;
    },

    changeRole: (access: ProjectAccess, userId: string, role: ProjectRole) =>
      db.transaction(async (tx) => {
        const { project, user } = access;
        const status = await lockForManaging(tx, access);
        const member = await checkChange(tx, access, status, userId, role);
        if (member.role !== role) {
          await repository.updateRole(tx, project.id, userId, role);
          await recordEvent(tx, {
            projectId: project.id,
            actorId: user.id,
            type: 'member.role_changed',
            details: { userId, name: member.name, from: member.role, to: role },
          });
        }
        return list(tx, project);
      }),

    remove: (access: ProjectAccess, userId: string) =>
      db.transaction(async (tx) => {
        const { project, user } = access;
        const status = await lockForManaging(tx, access);
        if (userId === user.id) {
          throw conflict(
            'cannot_remove_self',
            'Você não pode remover a si mesmo. Peça para outra pessoa da orientação fazer isso.',
          );
        }
        const member = await checkChange(tx, access, status, userId, null);
        await repository.deleteMember(tx, project.id, userId);
        await recordEvent(tx, {
          projectId: project.id,
          actorId: user.id,
          type: 'member.removed',
          details: { userId, name: member.name, role: member.role },
        });
        return list(tx, project);
      }),

    listInvitations: (user: User) => repository.listInvitations(db, user.id),

    answerInvitation: (user: User, projectId: string, answer: 'accept' | 'decline') =>
      db.transaction(async (tx) => {
        const respond =
          answer === 'accept' ? repository.acceptInvitation : repository.declineInvitation;
        const role = await respond(tx, projectId, user.id);
        if (!role) throw notFound('Este convite não existe mais.');
        await recordEvent(tx, {
          projectId,
          actorId: user.id,
          type: answer === 'accept' ? 'member.accepted' : 'member.declined',
          details: { role },
        });
      }),
  };
}
