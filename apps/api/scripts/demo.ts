/**
 * Cria contas e projetos de exemplo no sistema local. Com ele rodando: npm run demo
 * Pode repetir: o que já existe fica como está.
 *
 * Passa pela API, e não pelo banco, porque o banco local aceita um processo de cada vez.
 */
import type { CharterVersion, Project, ProjectRole, Session } from '@diario/shared';

// Fixo no computador local: estas contas têm senha pública e não podem ir para um servidor.
const API = 'http://localhost:3333/api';

/** Senha das três contas de exemplo. */
const PASSWORD = 'caderno123';
const ACCOUNTS = {
  ana: { name: 'Ana Souza', email: 'ana@escola.test' }, // estudante
  caio: { name: 'Caio Lima', email: 'caio@escola.test' }, // orientação
  bia: { name: 'Bia Rocha', email: 'bia@escola.test' }, // coorientação
};

const say = (text: string) => process.stdout.write(`${text}\n`);

async function call<T>(method: string, path: string, token?: string, body?: object) {
  const response = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });
  const payload = response.status === 204 ? undefined : await response.json();
  return { status: response.status, ok: response.ok, payload: payload as T };
}

/** Como `call`, mas para o que precisa dar certo. */
async function must<T>(method: string, path: string, token?: string, body?: object): Promise<T> {
  const { ok, status, payload } = await call<T>(method, path, token, body);
  if (!ok) throw new Error(`${method} ${path} respondeu ${status}: ${JSON.stringify(payload)}`);
  return payload;
}

async function signIn({ name, email }: { name: string; email: string }): Promise<string> {
  const created = await call<Session>('POST', '/auth/register', undefined, {
    name,
    email,
    institution: 'Escola Técnica',
    password: PASSWORD,
  });
  if (created.ok) return created.payload.accessToken;
  const session = await must<Session>('POST', '/auth/login', undefined, {
    email,
    password: PASSWORD,
  });
  return session.accessToken;
}

try {
  await fetch(`${API}/health`);
} catch {
  say('A API não está rodando. Abra outro terminal, rode "npm run dev" e tente de novo.');
  process.exit(1);
}

const ana = await signIn(ACCOUNTS.ana);
const caio = await signIn(ACCOUNTS.caio);
const bia = await signIn(ACCOUNTS.bia);
const existing = await must<Project[]>('GET', '/projects', ana);

/** Cria o projeto da Ana, ou devolve `null` se ele já existe. */
async function create(title: string, code: string): Promise<Project | null> {
  if (existing.some((project) => project.code === code)) return null;
  return must<Project>('POST', '/projects', ana, { title, code, role: 'student_researcher' });
}

const invite = ({ id }: Project, email: string, role: ProjectRole) =>
  must('POST', `/projects/${id}/members`, ana, { email, role });
const accept = ({ id }: Project, token: string) => must('POST', `/invitations/${id}/accept`, token);

const beans = await create('Germinação de feijão em solos salinos', 'FEIJAO-2026');
if (beans) {
  const charter = `/projects/${beans.id}/charter/pending`;
  await invite(beans, ACCOUNTS.caio.email, 'advisor');
  await accept(beans, caio);
  await invite(beans, ACCOUNTS.bia.email, 'co_advisor');
  await accept(beans, bia);
  const text = {
    problemStatement: 'A salinidade do solo reduz a germinação do feijão-carioca?',
    generalObjective: 'Medir a taxa de germinação em cinco concentrações de NaCl.',
    specificObjectives: ['Preparar as soluções', 'Contar as sementes germinadas a cada 24 horas'],
    justification: 'Parte das lavouras é irrigada com água de poço, que pode ser salobra.',
    hypotheses: 'A germinação cai conforme a salinidade sobe.',
    initialMethodology: 'Cinco repetições com 50 sementes por concentração.',
    startDate: '2026-12-01',
    expectedEndDate: '2027-06-30',
    changeReason: null,
    expectedRevision: null,
  };
  const first = await must<CharterVersion>('PUT', charter, ana, text);
  await must('POST', `${charter}/approve`, caio, { expectedRevision: first.revision });
  await must('POST', `/projects/${beans.id}/status`, caio, { status: 'active' });
  const second = await must<CharterVersion>('PUT', charter, ana, {
    ...text,
    generalObjective: 'Medir a germinação e o comprimento da raiz em quatro concentrações de NaCl.',
    changeReason: 'O laboratório ficou sem NaCl para a concentração mais alta.',
  });
  await must('POST', `${charter}/submit`, ana, { expectedRevision: second.revision });
}

const filter = await create('Filtro de baixo custo para água de chuva', 'FILTRO-2026');
if (filter) await invite(filter, ACCOUNTS.caio.email, 'advisor');

say(`
Pronto. Entre em http://localhost:5173 com uma destas contas:

  Estudante      ${ACCOUNTS.ana.email}
  Orientação     ${ACCOUNTS.caio.email}   (tem um termo para aprovar e um convite)
  Coorientação   ${ACCOUNTS.bia.email}

  Senha das três: ${PASSWORD}
`);
