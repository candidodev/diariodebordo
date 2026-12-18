import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createTransport } from 'nodemailer';
import type { Env } from '../env.ts';
import type { Logger } from '../logger.ts';
import { renderHtml, renderText } from './template.ts';

export interface Mail {
  to: string;
  subject: string;
  paragraphs: string[];
  action?: { label: string; url: string };
}

export interface Mailer {
  /** Não espera nem falha a requisição: e-mail fora do ar não pode impedir alguém de trabalhar. */
  send: (mail: Mail) => void;
}

export function createMailer(env: Env, logger: Logger): Mailer {
  const deliver = env.SMTP_URL ? smtp(env.SMTP_URL, env.MAIL_FROM) : toFolder(logger);
  return {
    send: (mail) => {
      deliver(mail).catch((error: unknown) => {
        logger.error({ err: error, subject: mail.subject }, 'E-mail não enviado');
      });
    },
  };
}

function smtp(url: string, from: string) {
  const transport = createTransport(url);
  return async (mail: Mail) => {
    await transport.sendMail({
      from,
      to: mail.to,
      subject: mail.subject,
      text: renderText(mail),
      html: renderHtml(mail),
    });
  };
}

/** Sem SMTP, grava o e-mail em arquivo. O link não vai para o registro, porque pode levar um token. */
function toFolder(logger: Logger) {
  const folder = resolve('.dados/emails');
  let sequence = 0;
  return async (mail: Mail) => {
    await mkdir(folder, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const file = resolve(folder, `${stamp}-${++sequence}.html`);
    await writeFile(file, renderHtml(mail), 'utf8');
    logger.info(
      { subject: mail.subject, file },
      'E-mail gravado em arquivo (sem SMTP configurado)',
    );
  };
}
