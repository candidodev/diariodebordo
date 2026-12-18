import type { Mail } from './mailer.ts';

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char,
  );

export function renderText({ paragraphs, action }: Mail): string {
  return [
    ...paragraphs,
    ...(action ? [`${action.label}: ${action.url}`] : []),
    'Diário de Bordo',
  ].join('\n\n');
}

/** Cores de docs/identidade-visual.md. E-mail não lê variáveis de CSS, por isso estão repetidas aqui. */
export function renderHtml({ subject, paragraphs, action }: Mail): string {
  const body = paragraphs
    .map((text) => `<p style="margin:0 0 16px">${escapeHtml(text)}</p>`)
    .join('');
  const button = action
    ? `<p style="margin:24px 0 0"><a href="${escapeHtml(action.url)}" style="display:inline-block;background:#2138C0;color:#FDFEFB;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">${escapeHtml(action.label)}</a></p>`
    : '';
  return `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px;background:#E9F1E4;font-family:Verdana,Arial,sans-serif;font-size:16px;line-height:1.5;color:#16213A">
<div style="max-width:560px;margin:0 auto;background:#FDFEFB;border-left:12px solid #0C5440;border-radius:2px 20px 20px 2px;padding:32px">
<h1 style="margin:0 0 20px;font-family:Georgia,serif;font-size:22px;line-height:1.25">${escapeHtml(subject)}</h1>
${body}${button}
</div>
<p style="max-width:560px;margin:16px auto 0;font-size:13px;color:#48566B">Diário de Bordo</p>
</body>
</html>
`;
}
