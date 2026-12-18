/**
 * Contratos da API: o que entra e o que sai de cada rota.
 * A API valida com estes schemas, o site reaproveita nos formulários e a documentação sai deles.
 */
import { z } from 'zod';
import {
  CHARTER_STATES,
  MEMBERSHIP_STATUSES,
  PROJECT_EVENT_TYPES,
  PROJECT_ROLES,
  PROJECT_STATUSES,
} from './domain.ts';

z.config(z.locales.pt());

/** A API trabalha com `Date`; o JSON leva texto ISO 8601. */
const timestamp = z
  .date()
  .transform((value) => value.toISOString())
  .meta({ type: 'string', format: 'date-time', example: '2026-12-18T14:30:00.000Z' });

const id = z.uuid('Identificador inválido.');

// ---------------------------------------------------------------- Acesso (RF01)

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(150)
  .pipe(z.email('Confira o e-mail. Ele precisa ser como nome@escola.com.'))
  .meta({ type: 'string', format: 'email', example: 'ana@escola.com' });

const newPassword = z
  .string()
  .min(8, 'Use pelo menos 8 caracteres.')
  .max(128, 'Use no máximo 128 caracteres.');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Escreva seu nome.').max(150),
  email,
  institution: z.string().trim().min(2, 'Diga qual é a sua escola ou instituição.').max(150),
  password: newPassword,
});
export type RegisterInput = z.output<typeof registerSchema>;

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Digite sua senha.').max(128),
  remember: z.boolean().default(false).meta({
    description: 'Mantém a sessão depois de fechar o navegador. Falso em computador compartilhado.',
  }),
});
export type LoginInput = z.output<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordInput = z.output<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(200),
  password: newPassword,
});
export type ResetPasswordInput = z.output<typeof resetPasswordSchema>;

export const userSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  institution: z.string().nullable(),
});
export type User = z.output<typeof userSchema>;

export const sessionSchema = z.object({
  accessToken: z.string(),
  expiresIn: z.int().meta({ description: 'Validade do accessToken, em segundos.' }),
  user: userSchema,
});
export type Session = z.output<typeof sessionSchema>;

// ---------------------------------------------------------------- Projetos (RF02, RF04)

const title = z.string().trim().min(3, 'Dê um título ao projeto.').max(255);
const code = z
  .string()
  .trim()
  .toUpperCase()
  .min(2, 'Use pelo menos 2 caracteres.')
  .max(50, 'Use no máximo 50 caracteres.')
  .regex(/^[A-Z0-9][A-Z0-9._/-]*$/, 'Use só letras sem acento, números, ponto, hífen ou barra.')
  .meta({ example: 'FEIJAO-2026' });
const role = z.enum(PROJECT_ROLES, 'Escolha um papel.');

export const createProjectSchema = z.object({
  title,
  code,
  role: role.meta({ description: 'Papel de quem está criando o projeto.' }),
});
export type CreateProjectInput = z.output<typeof createProjectSchema>;

export const updateProjectSchema = z.object({ title, code });
export type UpdateProjectInput = z.output<typeof updateProjectSchema>;

export const changeStatusSchema = z.object({ status: z.enum(PROJECT_STATUSES) });
export type ChangeStatusInput = z.output<typeof changeStatusSchema>;

export const projectParamsSchema = z.object({ projectId: id });
export const memberParamsSchema = z.object({ projectId: id, userId: id });

export const projectSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  code: z.string(),
  status: z.enum(PROJECT_STATUSES),
  charterState: z.enum(CHARTER_STATES),
  team: z.object({
    students: z.int(),
    advisors: z.int(),
    coAdvisors: z.int(),
    pendingStudents: z.int(),
    pendingAdvisors: z.int(),
  }),
  viewer: z
    .object({ role: z.enum(PROJECT_ROLES), isCreator: z.boolean() })
    .meta({ description: 'Vínculo de quem fez a requisição.' }),
  createdAt: timestamp,
});
export type Project = z.output<typeof projectSchema>;
export const projectListSchema = z.array(projectSchema);

// ---------------------------------------------------------------- Equipe e convites (RF03)

export const inviteMemberSchema = z.object({ email, role });
export type InviteMemberInput = z.output<typeof inviteMemberSchema>;

export const changeRoleSchema = z.object({ role });
export type ChangeRoleInput = z.output<typeof changeRoleSchema>;

export const memberSchema = z.object({
  userId: z.uuid(),
  name: z.string(),
  email: z.string(),
  institution: z.string().nullable(),
  role: z.enum(PROJECT_ROLES),
  status: z.enum(MEMBERSHIP_STATUSES),
  isCreator: z.boolean(),
  invitedAt: timestamp,
  joinedAt: timestamp.nullable(),
});
export type Member = z.output<typeof memberSchema>;
export const memberListSchema = z.array(memberSchema);

export const invitationSchema = z.object({
  projectId: z.uuid(),
  projectTitle: z.string(),
  projectCode: z.string(),
  role: z.enum(PROJECT_ROLES),
  invitedBy: z.string().nullable(),
  invitedAt: timestamp,
});
export type Invitation = z.output<typeof invitationSchema>;
export const invitationListSchema = z.array(invitationSchema);

// ---------------------------------------------------------------- Termo de abertura (RF05, RF06)

const longText = z
  .string()
  .trim()
  .max(10_000, 'Texto muito longo: o limite é de 10 mil caracteres.');
const optionalDate = z.iso.date('Data inválida.').nullable();

/** Campos do termo, na ordem em que aparecem no formulário e no documento. */
export const charterContentSchema = z.object({
  problemStatement: longText,
  generalObjective: longText,
  specificObjectives: z
    .array(z.string().trim().min(1, 'Escreva o objetivo ou remova a linha.').max(1000))
    .max(20, 'Use no máximo 20 objetivos específicos.'),
  justification: longText,
  hypotheses: longText,
  initialMethodology: longText,
  startDate: optionalDate,
  expectedEndDate: optionalDate,
});
export type CharterContent = z.output<typeof charterContentSchema>;

export const saveCharterSchema = charterContentSchema
  .extend({
    changeReason: z.string().trim().max(2000).nullable().meta({
      description: 'Justificativa da alteração. Obrigatória a partir da versão 2 (RF06).',
    }),
    expectedRevision: z.int().positive().nullable().meta({
      description:
        'Revisão que a pessoa estava editando, ou null para começar um texto novo. Evita que uma gravação apague a de outra pessoa.',
    }),
  })
  .refine(
    ({ startDate, expectedEndDate }) =>
      !startDate || !expectedEndDate || expectedEndDate >= startDate,
    { path: ['expectedEndDate'], error: 'O término não pode ser antes do início.' },
  );
export type SaveCharterInput = z.output<typeof saveCharterSchema>;

export const charterRevisionSchema = z.object({
  expectedRevision: z.int().positive().meta({
    description: 'Revisão que está na tela. Se o texto mudou depois disso, a API recusa.',
  }),
});
export type CharterRevisionInput = z.output<typeof charterRevisionSchema>;
/** O mesmo, quando a revisão vem no endereço (`?expectedRevision=3`). */
export const charterRevisionQuerySchema = z.object({
  expectedRevision: z.coerce.number().int().positive(),
});

const personSchema = z.object({ id: z.uuid(), name: z.string() });
export type Person = z.output<typeof personSchema>;

export const charterVersionSchema = charterContentSchema.extend({
  version: z.int(),
  revision: z.int().meta({ description: 'Sobe a cada gravação do texto pendente.' }),
  changeReason: z.string().nullable(),
  createdBy: personSchema,
  createdAt: timestamp,
  updatedBy: personSchema,
  updatedAt: timestamp,
  submittedAt: timestamp.nullable(),
  approvedBy: personSchema.nullable(),
  approvedAt: timestamp.nullable(),
});
export type CharterVersion = z.output<typeof charterVersionSchema>;
/** Da versão mais nova para a mais antiga. No máximo uma está sem aprovação, e é sempre a primeira. */
export const charterVersionListSchema = z.array(charterVersionSchema);

// ---------------------------------------------------------------- Histórico (RNF01)

export const eventQuerySchema = z.object({
  before: z.coerce.number().int().positive().optional().meta({
    description: 'Traz os registros anteriores a este id.',
  }),
});
export type EventQuery = z.output<typeof eventQuerySchema>;

export const projectEventSchema = z.object({
  id: z.int(),
  type: z.enum(PROJECT_EVENT_TYPES),
  actor: z.string(),
  details: z.record(z.string(), z.unknown()),
  createdAt: timestamp,
});
export type ProjectEvent = z.output<typeof projectEventSchema>;

export const projectEventPageSchema = z.object({
  items: z.array(projectEventSchema),
  nextBefore: z.int().nullable(),
});
export type ProjectEventPage = z.output<typeof projectEventPageSchema>;

// ---------------------------------------------------------------- Erros

export const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fields: z
      .record(z.string(), z.string())
      .optional()
      .meta({ description: 'Mensagem por campo, quando o erro é de preenchimento.' }),
  }),
});
export type ErrorBody = z.output<typeof errorSchema>;
