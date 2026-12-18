import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { refreshTokens, users } from '../src/db/schema.ts';
import { hashPassword, verifyPassword } from '../src/modules/auth/passwords.ts';
import { PASSWORD, as, signUp, useTestApp } from './support.ts';

const context = useTestApp();
const post = (path: string, body: object = {}) => request(context.app).post(path).send(body);
const cookieOf = (response: request.Response) => {
  const [cookie] = response.get('Set-Cookie') ?? [];
  return cookie ?? '';
};
const valueOf = (cookie: string) => cookie.split(';')[0] ?? '';

describe('RF01: cadastro e login', () => {
  it('cria a conta, inicia a sessão e nunca devolve a senha', async () => {
    const email = `ana-${randomUUID()}@escola.com`;
    const response = await post('/api/auth/register', {
      name: ' Ana Souza ',
      email: ` ${email.toUpperCase()} `,
      institution: 'Escola Técnica',
      password: PASSWORD,
    });
    expect(response.status).toBe(201);
    expect(response.body.user).toEqual({
      id: expect.any(String),
      name: 'Ana Souza',
      email,
      institution: 'Escola Técnica',
    });
    expect(JSON.stringify(response.body)).not.toContain('argon2');
    const [row] = await context.connection.db.select().from(users).where(eq(users.email, email));
    expect(row?.passwordHash).toMatch(/^\$argon2id\$/);
  });

  it('recusa e-mail repetido e aponta o campo', async () => {
    const person = await signUp(context, 'Bia');
    const response = await post('/api/auth/register', {
      name: 'Outra',
      email: person.email.toUpperCase(),
      institution: 'Escola',
      password: PASSWORD,
    });
    expect(response.status).toBe(409);
    expect(response.body.error.fields.email).toContain('Já existe');
  });

  it('explica cada campo inválido', async () => {
    const response = await post('/api/auth/register', { name: '', email: 'ana', password: '123' });
    expect(response.status).toBe(400);
    expect(Object.keys(response.body.error.fields).sort()).toEqual([
      'email',
      'institution',
      'name',
      'password',
    ]);
  });

  it('dá a mesma resposta para senha errada e para conta inexistente', async () => {
    const person = await signUp(context, 'Caio');
    const wrong = await post('/api/auth/login', { email: person.email, password: 'errada' });
    const unknown = await post('/api/auth/login', { email: 'nao@existe.com', password: 'errada' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it('aceita a mesma senha digitada com acentos em outra forma Unicode', async () => {
    const hash = await hashPassword('maçã verde'.normalize('NFD'));
    await expect(verifyPassword('maçã verde'.normalize('NFC'), hash)).resolves.toBe(true);
    await expect(verifyPassword('maca verde', hash)).resolves.toBe(false);
  });

  it('recusa requisição sem token ou com token adulterado', async () => {
    const person = await signUp(context, 'Davi');
    await request(context.app).get('/api/auth/me').expect(401);
    await as(context, { ...person, token: `${person.token}x` })
      .get('/auth/me')
      .expect(401);
    await as(context, person).get('/auth/me').expect(200);
  });
});

describe('sessão', () => {
  it('guarda o refresh token em cookie que o JavaScript não lê', async () => {
    const person = await signUp(context, 'Eva');
    const credentials = { email: person.email, password: PASSWORD };
    const browser = cookieOf(await post('/api/auth/login', credentials));
    expect(browser).toContain('HttpOnly');
    expect(browser).toContain('SameSite=Strict');
    expect(browser).toContain('Path=/api/auth');
    // Computador compartilhado: some ao fechar o navegador.
    expect(browser).not.toContain('Expires');
    const device = cookieOf(await post('/api/auth/login', { ...credentials, remember: true }));
    expect(device).toContain('Expires');
  });

  it('renova, tolera duas abas juntas e derruba a sessão se um token antigo reaparece', async () => {
    const person = await signUp(context, 'Fabio');
    const login = await post('/api/auth/login', { email: person.email, password: PASSWORD });
    const first = valueOf(cookieOf(login));
    const refresh = (cookie: string) => post('/api/auth/refresh').set('Cookie', cookie);

    const second = await refresh(first).expect(200);
    await refresh(first).expect(200);

    // Um minuto depois, o mesmo token só pode ser uma cópia.
    await context.connection.db
      .update(refreshTokens)
      .set({ rotatedAt: new Date(Date.now() - 60_000) })
      .where(eq(refreshTokens.userId, person.id));
    await refresh(first).expect(401);
    await refresh(valueOf(cookieOf(second))).expect(401);
  });

  it('encerra a sessão ao sair', async () => {
    const person = await signUp(context, 'Gabi');
    const login = await post('/api/auth/login', { email: person.email, password: PASSWORD });
    const cookie = valueOf(cookieOf(login));
    await post('/api/auth/logout').set('Cookie', cookie).expect(204);
    await post('/api/auth/refresh').set('Cookie', cookie).expect(401);
  });
});

describe('RF01: recuperação de senha', () => {
  it('não revela se o e-mail tem conta', async () => {
    const before = context.outbox.length;
    await post('/api/auth/forgot-password', { email: 'ninguem@escola.com' }).expect(204);
    expect(context.outbox).toHaveLength(before);
  });

  it('troca a senha uma única vez e encerra as outras sessões', async () => {
    const person = await signUp(context, 'Hugo');
    const login = await post('/api/auth/login', { email: person.email, password: PASSWORD });
    await post('/api/auth/forgot-password', { email: person.email }).expect(204);
    const mail = context.outbox.at(-1);
    expect(mail?.to).toBe(person.email);
    const token = mail?.action?.url.split('#')[1];

    const change = { token, password: 'outra senha boa' };
    await post('/api/auth/reset-password', change).expect(204);
    await post('/api/auth/reset-password', change).expect(400);
    await post('/api/auth/refresh')
      .set('Cookie', valueOf(cookieOf(login)))
      .expect(401);
    await post('/api/auth/login', { email: person.email, password: PASSWORD }).expect(401);
    await post('/api/auth/login', { email: person.email, password: 'outra senha boa' }).expect(200);
  });
});
