import { toast } from 'sonner';
import { messageOf } from './forms';

/**
 * Espera a ação e avisa o resultado. Devolve se deu certo.
 *
 * Recebe a promessa do `mutateAsync` de propósito: os callbacks do `mutate` não rodam se o componente
 * sair da tela, e é isso que acontece ao aceitar um convite, aprovar um termo ou remover alguém.
 */
export async function announce(action: Promise<unknown>, success: string): Promise<boolean> {
  try {
    await action;
  } catch (error) {
    toast.error(messageOf(error));
    return false;
  }
  toast.success(success);
  return true;
}
