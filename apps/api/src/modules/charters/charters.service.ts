import { canApproveCharter, canEditCharter, missingCharterFields } from '@diario/shared';
import type { CharterRequiredField, SaveCharterInput } from '@diario/shared';
import type { Database, Queryable } from '../../db/client.ts';
import { charterChanged } from '../../http/error-handler.ts';
import { AppError, conflict, forbidden, invalidField } from '../../http/errors.ts';
import type { ProjectAccess } from '../../http/project-access.ts';
import type { Mailer } from '../../mail/mailer.ts';
import { recordEvent } from '../events/events.repository.ts';
import { lockProjectStatus } from '../projects/projects.repository.ts';
import * as repository from './charters.repository.ts';
import type { VersionRow } from './charters.repository.ts';

const REQUIRED_MESSAGES: Record<CharterRequiredField, string> = {
  problemStatement: 'Descreva o problema de pesquisa.',
  generalObjective: 'Escreva o objetivo geral.',
  changeReason: 'Explique por que o termo precisa mudar.',
};

export type ChartersService = ReturnType<typeof createChartersService>;

export function createChartersService(deps: { db: Database; mailer: Mailer; appUrl: string }) {
  const { db, mailer, appUrl } = deps;

  /** Trava o projeto e devolve as versões, com a pendente (se houver) separada. */
  async function open(tx: Queryable, { project }: ProjectAccess) {
    const status = await lockProjectStatus(tx, project.id);
    if (!canEditCharter(status)) {
      throw conflict('project_archived', 'Projeto arquivado é só para consulta.');
    }
    const versions = await repository.listVersions(tx, project.id);
    return { versions, pending: versions.find((version) => version.approvedAt === null) };
  }

  /**
   * A aprovação precisa valer para o texto que a pessoa leu, e uma gravação não pode apagar a de outra.
   * Por isso toda ação diz qual revisão estava na tela.
   */
  function assertSeen(pending: VersionRow | undefined, seen: number): asserts pending {
    if (pending?.revision !== seen) throw charterChanged();
  }

  function assertComplete(pending: VersionRow): void {
    const missing = missingCharterFields(pending, pending.version > 1);
    if (missing.length === 0) return;
    throw new AppError(
      400,
      'charter_incomplete',
      'O termo ainda não pode seguir: falta preencher campos obrigatórios.',
      Object.fromEntries(missing.map((field) => [field, REQUIRED_MESSAGES[field]])),
    );
  }

  async function latest(tx: Queryable, projectId: string): Promise<VersionRow> {
    const [version] = await repository.listVersions(tx, projectId);
    if (!version) throw new Error('Termo não gravado.');
    return version;
  }

  return {
    list: ({ project }: ProjectAccess) => repository.listVersions(db, project.id),

    /** Cria a versão pendente ou grava por cima dela. Versão aprovada nunca muda (RF06). */
    save: (access: ProjectAccess, { expectedRevision, ...input }: SaveCharterInput) =>
      db.transaction(async (tx) => {
        const { project, user } = access;
        const { versions, pending } = await open(tx, access);
        const version = pending?.version ?? (versions[0]?.version ?? 0) + 1;
        if (version > 1 && !input.changeReason) {
          throw invalidField(
            400,
            'change_reason_required',
            'changeReason',
            REQUIRED_MESSAGES.changeReason,
          );
        }
        const content = { ...input, changeReason: version > 1 ? input.changeReason : null };
        const edition = { updatedBy: user.id, updatedAt: new Date() };

        if (expectedRevision === null) {
          if (pending) throw charterChanged();
          await repository.insertVersion(tx, {
            ...content,
            ...edition,
            projectId: project.id,
            version,
            createdBy: user.id,
          });
        } else {
          assertSeen(pending, expectedRevision);
          await repository.updatePending(tx, project.id, {
            ...content,
            ...edition,
            revision: pending.revision + 1,
          });
        }
        await recordEvent(tx, {
          projectId: project.id,
          actorId: user.id,
          type: pending ? 'charter.updated' : 'charter.created',
          details: { version },
        });
        return latest(tx, project.id);
      }),

    /** Avisa a orientação de que o texto está pronto para ser lido. */
    async submit(access: ProjectAccess, seen: number) {
      const { project, user } = access;
      const { version, advisors } = await db.transaction(async (tx) => {
        const { pending } = await open(tx, access);
        assertSeen(pending, seen);
        assertComplete(pending);
        if (pending.submittedAt) return { version: pending, advisors: [] };
        await repository.updatePending(tx, project.id, { submittedAt: new Date() });
        await recordEvent(tx, {
          projectId: project.id,
          actorId: user.id,
          type: 'charter.submitted',
          details: { version: pending.version },
        });
        const people = await repository.listActivePeople(tx, project.id);
        return {
          version: await latest(tx, project.id),
          advisors: people.filter(({ id, role }) => role === 'advisor' && id !== user.id),
        };
      });
      for (const advisor of advisors) {
        mailer.send({
          to: advisor.email,
          subject: `Termo de abertura para aprovar: ${project.title}`,
          paragraphs: [
            `Olá, ${advisor.name}.`,
            `${user.name} enviou o termo de abertura do projeto "${project.title}" para a sua aprovação.`,
          ],
          action: { label: 'Ler o termo', url: `${appUrl}/projetos/${project.id}/termo` },
        });
      }
      return version;
    },

    /** RN03: só a orientação aprova, e só o texto que ela leu. */
    async approve(access: ProjectAccess, seen: number) {
      const { project, user, viewer } = access;
      if (!canApproveCharter(viewer)) {
        throw forbidden('Só quem orienta pode aprovar o termo de abertura.');
      }
      const { version, team } = await db.transaction(async (tx) => {
        const { pending } = await open(tx, access);
        assertSeen(pending, seen);
        assertComplete(pending);
        const now = new Date();
        await repository.updatePending(tx, project.id, {
          submittedAt: pending.submittedAt ?? now,
          approvedBy: user.id,
          approvedAt: now,
        });
        await recordEvent(tx, {
          projectId: project.id,
          actorId: user.id,
          type: 'charter.approved',
          details: { version: pending.version },
        });
        const people = await repository.listActivePeople(tx, project.id);
        return {
          version: await latest(tx, project.id),
          team: people.filter(({ id }) => id !== user.id),
        };
      });
      for (const person of team) {
        mailer.send({
          to: person.email,
          subject: `Termo de abertura aprovado: ${project.title}`,
          paragraphs: [
            `Olá, ${person.name}.`,
            `${user.name} aprovou a versão ${version.version} do termo de abertura do projeto "${project.title}".`,
          ],
          action: { label: 'Abrir o projeto', url: `${appUrl}/projetos/${project.id}` },
        });
      }
      return version;
    },

    /** Desiste de uma revisão. A versão aprovada continua valendo e o histórico guarda o que houve. */
    discard: (access: ProjectAccess, seen: number) =>
      db.transaction(async (tx) => {
        const { project, user, viewer } = access;
        const { pending } = await open(tx, access);
        assertSeen(pending, seen);
        if (pending.version === 1) {
          throw conflict('first_version', 'A primeira versão do termo não pode ser descartada.');
        }
        if (pending.createdBy.id !== user.id && !canApproveCharter(viewer)) {
          throw forbidden('Só quem começou a revisão ou quem orienta pode descartá-la.');
        }
        await repository.deletePending(tx, project.id);
        await recordEvent(tx, {
          projectId: project.id,
          actorId: user.id,
          type: 'charter.discarded',
          details: { version: pending.version, changeReason: pending.changeReason },
        });
      }),
  };
}
