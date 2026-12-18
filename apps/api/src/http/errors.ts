/** Erro esperado: vira uma resposta com mensagem que a pessoa entende. */
export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string> | undefined;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const unauthorized = (message = 'Entre na sua conta para continuar.') =>
  new AppError(401, 'unauthorized', message);

export const forbidden = (message: string) => new AppError(403, 'forbidden', message);

export const notFound = (message: string) => new AppError(404, 'not_found', message);

export const conflict = (code: string, message: string, fields?: Record<string, string>) =>
  new AppError(409, code, message, fields);

/** Erro de um campo do formulário: a mensagem aparece junto do campo. */
export const invalidField = (
  status: 400 | 404 | 409,
  code: string,
  field: string,
  message: string,
) => new AppError(status, code, message, { [field]: message });
