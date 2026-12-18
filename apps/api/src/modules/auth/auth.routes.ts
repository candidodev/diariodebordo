import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  sessionSchema,
  userSchema,
} from '@diario/shared';
import type { RateLimits } from '../../http/rate-limit.ts';
import { route } from '../../http/route.ts';
import type { RouteGroup } from '../../http/route.ts';
import type { AuthController } from './auth.controller.ts';

export function authRoutes(controller: AuthController, limits: RateLimits): RouteGroup {
  return {
    tag: 'Acesso',
    basePath: '/auth',
    routes: [
      route({
        method: 'post',
        path: '/register',
        summary: 'Cria a conta e já inicia a sessão (RF01)',
        access: 'public',
        body: registerSchema,
        status: 201,
        response: sessionSchema,
        errors: { 409: 'Já existe uma conta com este e-mail.' },
        before: [limits.credentials],
        handler: controller.register,
      }),
      route({
        method: 'post',
        path: '/login',
        summary: 'Inicia a sessão (RF01)',
        access: 'public',
        body: loginSchema,
        response: sessionSchema,
        errors: { 401: 'E-mail ou senha incorretos.', 429: 'Muitas tentativas com este e-mail.' },
        before: [limits.login],
        handler: controller.login,
      }),
      route({
        method: 'post',
        path: '/refresh',
        summary: 'Renova o accessToken com o cookie da sessão',
        access: 'public',
        response: sessionSchema,
        errors: { 401: 'Não há sessão, ou ela terminou.' },
        handler: controller.refresh,
      }),
      route({
        method: 'post',
        path: '/logout',
        summary: 'Encerra a sessão deste aparelho',
        access: 'public',
        handler: controller.logout,
      }),
      route({
        method: 'post',
        path: '/forgot-password',
        summary: 'Envia o link para criar uma nova senha (RF01)',
        access: 'public',
        body: forgotPasswordSchema,
        before: [limits.credentials],
        handler: controller.forgotPassword,
      }),
      route({
        method: 'post',
        path: '/reset-password',
        summary: 'Troca a senha e encerra todas as sessões (RF01)',
        access: 'public',
        body: resetPasswordSchema,
        before: [limits.credentials],
        handler: controller.resetPassword,
      }),
      route({
        method: 'get',
        path: '/me',
        summary: 'Dados de quem está na sessão',
        access: 'user',
        response: userSchema,
        handler: ({ user }) => Promise.resolve(user),
      }),
    ],
  };
}
