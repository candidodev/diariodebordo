import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { PROJECT_ROLES, ROLE_LABELS } from '@diario/shared';
import type { ProjectRole } from '@diario/shared';
import { cn } from 'cn';

interface RoleSelectProps extends ComponentProps<'select'> {
  options?: readonly ProjectRole[];
}

/** Seletor nativo: no celular abre a lista do próprio sistema. */
export function RoleSelect({ options = PROJECT_ROLES, className, ...props }: RoleSelectProps) {
  return (
    <span className="relative inline-flex">
      <select
        className={cn(
          'h-11 w-full cursor-pointer appearance-none canto-campo border border-input bg-folha pr-10 pl-3.5 text-base focus-visible:border-ring focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:bg-papel disabled:text-tinta-suave',
          className,
        )}
        {...props}
      >
        {options.map((role) => (
          <option key={role} value={role}>
            {ROLE_LABELS[role].long}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-tinta-suave"
      />
    </span>
  );
}
