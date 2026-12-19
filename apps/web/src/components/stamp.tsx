import { cn } from 'cn';
import { formatMoment } from '@/lib/format';

interface StampProps {
  label: string;
  by: string;
  at: string;
  /** Anima só no instante em que a pessoa acabou de carimbar. */
  fresh?: boolean;
}

/**
 * O carimbo do documento, como um datador de mesa: o quê em cima, a data no meio e quem embaixo.
 * Aparece uma vez por versão aprovada.
 */
export function Stamp({ label, by, at, fresh = false }: StampProps) {
  const { day, time } = formatMoment(at);
  return (
    <div
      className={cn(
        'canto-folha w-fit -rotate-2 border-4 border-selo text-center text-selo',
        fresh && 'animate-carimbar',
      )}
    >
      <p className="py-2 pr-8 pl-6 text-lg font-semibold">{label}</p>
      <time dateTime={at} className="block border-y-2 border-selo py-2 pr-8 pl-6">
        <span className="font-titulo text-2xl font-bold tracking-tight sm:text-3xl">{day}</span>{' '}
        <span className="ml-1.5 text-lg font-semibold whitespace-nowrap">às {time}</span>
      </time>
      <p className="py-2 pr-8 pl-6 text-lg font-semibold">{by}</p>
    </div>
  );
}
