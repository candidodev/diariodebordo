import { LABEL, LOGO_WIDTH, SILHOUETTE, SPINE, WORDMARK } from './logo-paths';

interface LogoProps {
  /** `negative` para fundo escuro. */
  tone?: 'default' | 'negative';
  className?: string;
}

/** Um "D" que é um caderno: lombada reta à esquerda, cantos redondos à direita, etiqueta no meio. */
function Mark({ tone }: { tone: NonNullable<LogoProps['tone']> }) {
  if (tone === 'negative') {
    return (
      <>
        <path className="fill-folha" fillRule="evenodd" d={SILHOUETTE + LABEL} />
        <path className="fill-lombada-clara" d={SPINE} />
      </>
    );
  }
  return (
    <>
      <path className="fill-capa" d={SILHOUETTE} />
      <path className="fill-lombada" d={SPINE} />
      <path className="fill-folha" d={LABEL} />
    </>
  );
}

export function LogoMark({ tone = 'default', className }: LogoProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Diário de Bordo">
      <Mark tone={tone} />
    </svg>
  );
}

export function Logo({ tone = 'default', className }: LogoProps) {
  return (
    <svg
      viewBox={`0 0 ${LOGO_WIDTH} 64`}
      className={className}
      role="img"
      aria-label="Diário de Bordo"
    >
      <Mark tone={tone} />
      <path className={tone === 'negative' ? 'fill-folha' : 'fill-tinta'} d={WORDMARK} />
    </svg>
  );
}
