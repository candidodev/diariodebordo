import { Toaster as Sonner, type ToasterProps } from 'sonner';

/** Avisos curtos do resultado de uma ação. Verde para o que deu certo, vermelho para erro. */
const Toaster = (props: ToasterProps) => (
  <Sonner
    position="bottom-center"
    toastOptions={{
      classNames: {
        toast:
          '![border-radius:var(--canto-peca)] !border-0 !px-5 !bg-tinta !font-sans !text-base !text-folha !shadow-lg',
        error: '!bg-correcao',
        description: '!text-folha/90',
      },
    }}
    icons={{ success: null, error: null }}
    {...props}
  />
);

export { Toaster };
