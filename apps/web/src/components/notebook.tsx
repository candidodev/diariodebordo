import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import type { ProjectStatus } from '@diario/shared';
import { cn } from 'cn';

/** A capa conta o estado: sem capa enquanto é rascunho, desbotada na pausa, com elástico no fim. */
const COVERS: Record<ProjectStatus, { cover: string; spine: string }> = {
  draft: { cover: 'border-2 border-dashed border-traco bg-papel', spine: 'bg-pauta' },
  active: { cover: 'bg-capa', spine: 'bg-lombada' },
  paused: { cover: 'bg-lombada-clara', spine: 'bg-traco' },
  completed: { cover: 'bg-capa', spine: 'bg-lombada' },
  archived: { cover: 'bg-traco', spine: 'bg-tinta-suave' },
};

interface NotebookProps {
  title: string;
  code: string;
  status: ProjectStatus;
  /** Endereço do projeto. Sem ele o caderno é só um desenho, e o leitor de tela não o anuncia. */
  to?: string;
  /** Marcador amarelo saindo das folhas, como os de "assine aqui": é a vez de quem está olhando. */
  flagged?: boolean;
  className?: string;
}

/**
 * Cada projeto é um caderno, com o desenho do logo: lombada reta, lado redondo e etiqueta no meio.
 * As medidas acompanham a largura (`cqw`), então ele funciona de miniatura a página inteira.
 * No celular fica deitado, para o título caber em letra de ler.
 */
export function Notebook({ title, code, status, to, flagged, className }: NotebookProps) {
  const { cover, spine } = COVERS[status];
  const name = title || 'Título do projeto';
  return (
    <div
      aria-hidden={to ? undefined : true}
      className={cn(
        '@container [--curva:3rem] [--fio:1.5px] [--moldura:4px] [--respiro:1rem] sm:[--curva:30cqw] sm:[--respiro:7cqw]',
        className,
      )}
    >
      {/* O foco contorna o caderno inteiro: em volta do texto, a etiqueta cortaria o contorno. */}
      <div className="canto-capa group/caderno relative perspective-[110rem] outline-offset-6 outline-caneta has-focus-visible:outline-3">
        {flagged && (
          <span className="absolute top-1/2 -right-3 h-9 w-12 -translate-y-1/2 rounded-r-lg bg-marca" />
        )}
        {/* As folhas: um fio aparece por baixo da capa, e o resto quando ela abre. */}
        <span className="canto-capa absolute inset-0 translate-x-[3px] translate-y-[3px] border border-margem bg-folha bg-[repeating-linear-gradient(transparent_0_1.1rem,var(--pauta)_1.1rem_calc(1.1rem+1px))]" />
        <div
          className={cn(
            'canto-capa relative flex origin-left overflow-hidden transition-transform duration-300 ease-out sm:aspect-6/7',
            to &&
              'motion-safe:group-has-focus-visible/caderno:-rotate-y-25 motion-safe:pointer-fine:group-hover/caderno:-rotate-y-25',
            cover,
          )}
        >
          <span className={cn('w-4 shrink-0 sm:w-[15cqw]', spine)} />
          <div className="flex min-w-0 flex-1 items-center p-(--respiro)">
            <div className="etiqueta flex min-h-28 w-full min-w-0 flex-col py-4 pr-6 pl-4.5 sm:min-h-[56cqw] sm:pt-[8cqw] sm:pr-[7.5cqw] sm:pb-[6cqw] sm:pl-[6cqw]">
              <h2
                style={{ '--letra': `${titleSize(name)}cqw` } as CSSProperties}
                className="mb-2 line-clamp-6 pb-[0.2em] text-xl leading-[1.15] wrap-break-word hyphens-auto [hyphenate-limit-chars:14_5_4] sm:text-(length:--letra)"
              >
                {to ? (
                  <Link to={to} className="outline-none after:absolute after:inset-0">
                    {name}
                  </Link>
                ) : (
                  name
                )}
              </h2>
              <p className="mt-auto border-t border-traco pt-1.5 text-[0.9375rem] leading-tight wrap-anywhere sm:text-[6.2cqw]">
                {code || 'Código'}
              </p>
            </div>
          </div>
          {status === 'completed' && (
            <span className="absolute inset-y-0 right-4 w-2 bg-lombada sm:right-[5cqw] sm:w-[2.6cqw]" />
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Letra da etiqueta, em % da largura do caderno. Diminui para a palavra mais longa caber inteira:
 * "Eletrodeposição" partida ao meio é pior do que um pouco menor. Abaixo de 5 já não se lê,
 * e aí a palavra quebra mesmo.
 */
function titleSize(title: string): number {
  const longest = Math.max(...title.split(/\s+/).map(wordWidth));
  return Math.max(5, Math.min(title.length > 60 ? 6.6 : 8, 52 / longest));
}

/** Largura aproximada de uma palavra em Besley, em múltiplos do tamanho da letra. */
function wordWidth(word: string): number {
  return [...word].reduce((sum, letter) => {
    if (/[mwMW]/.test(letter)) return sum + 0.95;
    if (/[fijlrtíI]/.test(letter)) return sum + 0.42;
    return sum + (letter === letter.toLowerCase() ? 0.58 : 0.82);
  }, 0);
}
