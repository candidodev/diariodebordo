import { cn } from 'cn';
import { formatMomentLong } from '@/lib/format';

interface StampProps {
  label: string;
  by: string;
  at: string;
  /** Anima só no instante em que a pessoa acabou de carimbar. */
  fresh?: boolean;
}

/** O carimbo do documento: o quê, quem e quando. Aparece uma vez por versão aprovada. */
export function Stamp({ label, by, at, fresh = false }: StampProps) {
  return (
    <div
      className={cn(
        'grid w-fit gap-0.5 rounded-md border-3 border-selo px-6 py-4 text-selo',
        fresh && 'animate-carimbar',
      )}
    >
      <span className="font-titulo text-xl font-bold">{label}</span>
      <span className="font-semibold">{by}</span>
      <time dateTime={at} className="text-[0.9375rem]">
        {formatMomentLong(at)}
      </time>
    </div>
  );
}
