/**
 * Tabelas da etapa 1, a partir do dicionário de dados da especificação (issue #1).
 * O que foi acrescentado ao dicionário está marcado com "Acréscimo" e explicado em docs/primeira-etapa.md.
 * Regras que o Drizzle não descreve (gatilhos) ficam em drizzle/0001_regras_de_negocio.sql.
 */
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import type {
  MembershipStatus,
  ProjectEventType,
  ProjectRole,
  ProjectStatus,
} from '@diario/shared';

/** Sempre com fuso: a especificação pede a data e a hora reais de cada registro. */
const instant = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 150 }).notNull(),
  email: varchar('email', { length: 150 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  institution: varchar('institution', { length: 150 }),
  createdAt: instant('created_at').notNull().defaultNow(),
});

/** Acréscimo: sessões, para poder encerrar o acesso de um aparelho. Guarda só o hash do token. */
export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Todos os tokens nascidos do mesmo login. */
    familyId: uuid('family_id').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    persistent: boolean('persistent').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
    expiresAt: instant('expires_at').notNull(),
    rotatedAt: instant('rotated_at'),
    revokedAt: instant('revoked_at'),
  },
  (table) => [index('refresh_tokens_family_idx').on(table.familyId)],
);

/** Acréscimo: recuperação de senha (RF01). Guarda só o hash do token. */
export const passwordResetTokens = pgTable('password_reset_tokens', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  createdAt: instant('created_at').notNull().defaultNow(),
  expiresAt: instant('expires_at').notNull(),
  usedAt: instant('used_at'),
});

export const projects = pgTable(
  'projects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    title: varchar('title', { length: 255 }).notNull(),
    code: varchar('code', { length: 50 }).notNull().unique(),
    status: varchar('status', { length: 30 }).$type<ProjectStatus>().notNull().default('draft'),
    visibility: varchar('visibility', { length: 20 })
      .$type<'private' | 'public'>()
      .notNull()
      .default('private'),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id),
    createdAt: instant('created_at').notNull().defaultNow(),
    updatedAt: instant('updated_at').notNull().defaultNow(),
  },
  (table) => [
    check(
      'projects_status_check',
      sql`${table.status} IN ('draft', 'active', 'paused', 'completed', 'archived')`,
    ),
    check('projects_visibility_check', sql`${table.visibility} IN ('private', 'public')`),
  ],
);

export const projectMembers = pgTable(
  'project_members',
  {
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 30 }).$type<ProjectRole>().notNull(),
    status: varchar('status', { length: 20 })
      .$type<MembershipStatus>()
      .notNull()
      .default('pending'),
    /** Acréscimo: quem convidou e quando. `joined_at` passa a marcar só o aceite. */
    invitedBy: uuid('invited_by').references(() => users.id),
    invitedAt: instant('invited_at').notNull().defaultNow(),
    joinedAt: instant('joined_at'),
  },
  (table) => [
    primaryKey({ columns: [table.projectId, table.userId] }),
    index('project_members_user_idx').on(table.userId),
    check(
      'project_members_role_check',
      sql`${table.role} IN ('student_researcher', 'advisor', 'co_advisor')`,
    ),
    check('project_members_status_check', sql`${table.status} IN ('pending', 'active')`),
  ],
);

export const projectCharters = pgTable(
  'project_charters',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    version: integer('version').notNull().default(1),
    problemStatement: text('problem_statement').notNull(),
    generalObjective: text('general_objective').notNull(),
    specificObjectives: jsonb('specific_objectives').$type<string[]>().notNull().default([]),
    justification: text('justification').notNull().default(''),
    hypotheses: text('hypotheses').notNull().default(''),
    initialMethodology: text('initial_methodology').notNull().default(''),
    startDate: date('start_date', { mode: 'string' }),
    expectedEndDate: date('expected_end_date', { mode: 'string' }),
    changeReason: text('change_reason'),
    /** Acréscimo: sobe a cada gravação, para a aprovação valer exatamente para o texto lido. */
    revision: integer('revision').notNull().default(1),
    /** Acréscimo: autoria de cada gravação, exigida pelo RNF01. */
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id),
    createdAt: instant('created_at').notNull().defaultNow(),
    updatedBy: uuid('updated_by')
      .notNull()
      .references(() => users.id),
    updatedAt: instant('updated_at').notNull().defaultNow(),
    /** Acréscimo: quando a equipe avisou a orientação de que o texto está pronto. */
    submittedAt: instant('submitted_at'),
    approvedBy: uuid('approved_by').references(() => users.id),
    approvedAt: instant('approved_at'),
  },
  (table) => [
    uniqueIndex('project_charters_version_unique').on(table.projectId, table.version),
    uniqueIndex('project_charters_one_pending')
      .on(table.projectId)
      .where(sql`${table.approvedBy} IS NULL`),
    check(
      'project_charters_approval_check',
      sql`(${table.approvedBy} IS NULL) = (${table.approvedAt} IS NULL)`,
    ),
    check(
      'project_charters_change_reason_check',
      sql`${table.version} = 1 OR length(trim(coalesce(${table.changeReason}, ''))) > 0`,
    ),
    check(
      'project_charters_period_check',
      sql`${table.expectedEndDate} IS NULL OR ${table.startDate} IS NULL OR ${table.expectedEndDate} >= ${table.startDate}`,
    ),
  ],
);

/** Acréscimo: trilha de auditoria do projeto (RNF01). Cada linha nasce na mesma transação do fato. */
export const projectEvents = pgTable(
  'project_events',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    actorId: uuid('actor_id')
      .notNull()
      .references(() => users.id),
    type: varchar('type', { length: 40 }).$type<ProjectEventType>().notNull(),
    details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [index('project_events_project_idx').on(table.projectId, table.id.desc())],
);
