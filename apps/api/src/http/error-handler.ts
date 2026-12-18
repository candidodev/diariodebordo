import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ErrorBody } from '@diario/shared';
import type { Logger } from '../logger.ts';
import { AppError, conflict, invalidField } from './errors.ts';

/** Traduz violações de constraint. São a rede de segurança para requisições simultâneas. */
const CONSTRAINT_ERRORS: Record<string, () => AppError> = {
  users_email_unique: () =>
    invalidField(409, 'email_taken', 'email', 'Já existe uma conta com este e-mail.'),
  projects_code_unique: () =>
    invalidField(409, 'code_taken', 'code', 'Este código já está em uso. Escolha outro.'),
  project_team_minimum: () =>
    conflict(
      'team_minimum',
      'O projeto precisa ter pelo menos 1 estudante e 1 pessoa na orientação com convite aceito.',
    ),
  project_members_project_id_user_id_pk: () =>
    invalidField(409, 'already_member', 'email', 'Essa pessoa já está na equipe.'),
  project_charters_version_unique: charterChanged,
  project_charters_one_pending: charterChanged,
  approved_charter_immutable: () =>
    conflict('charter_approved', 'Esta versão já foi aprovada e não pode mais mudar.'),
};

export function charterChanged(): AppError {
  return conflict(
    'charter_changed',
    'Outra pessoa mudou o termo enquanto ele estava aberto aqui. Recarregue para ver o texto atual.',
  );
}

/** O Drizzle embrulha o erro do banco em `cause`. */
export function constraintOf(error: unknown): string | undefined {
  for (let current = error; current instanceof Error; current = current.cause) {
    if ('constraint' in current && typeof current.constraint === 'string') {
      return current.constraint;
    }
  }
  return undefined;
}

function toAppError(error: unknown): AppError | null {
  if (error instanceof AppError) return error;
  const constraint = constraintOf(error);
  if (constraint) return CONSTRAINT_ERRORS[constraint]?.() ?? null;
  // Erros do leitor de JSON do Express.
  if (error instanceof Error && 'type' in error) {
    if (error.type === 'entity.parse.failed') {
      return new AppError(400, 'invalid_json', 'O corpo da requisição não é um JSON válido.');
    }
    if (error.type === 'entity.too.large') {
      return new AppError(413, 'too_large', 'O conteúdo enviado é grande demais.');
    }
  }
  return null;
}

export const routeNotFound: RequestHandler = () => {
  throw new AppError(404, 'route_not_found', 'Este endereço não existe na API.');
};

export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (error: unknown, _req, res, _next) => {
    const known = toAppError(error);
    if (!known) logger.error({ err: error }, 'Erro inesperado');
    const { status, code, message, fields } =
      known ??
      new AppError(
        500,
        'internal',
        'Algo falhou do nosso lado. Tente de novo em alguns instantes.',
      );
    const body: ErrorBody = { error: { code, message, ...(fields && { fields }) } };
    res.status(status).json(body);
  };
}
