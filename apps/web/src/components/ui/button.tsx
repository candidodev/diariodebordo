import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 canto-peca text-base font-semibold whitespace-nowrap transition-[color,background-color,border-color] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-caneta-forte',
        /** Aprovar e ativar: a ação do carimbo. */
        seal: 'bg-selo text-folha hover:bg-lombada',
        destructive: 'bg-destructive text-folha hover:bg-correcao/90',
        outline:
          'border border-input bg-folha text-tinta hover:border-caneta hover:bg-caneta-clara hover:text-caneta-forte',
        ghost: 'text-caneta hover:bg-accent hover:text-accent-foreground',
        link: 'text-primary underline underline-offset-4 hover:text-caneta-forte',
      },
      size: {
        /** 44px: alvo de toque confortável para usar no laboratório, com uma mão só. */
        default: 'h-11 pr-6 pl-5',
        sm: 'h-9 pr-4 pl-3 text-[0.9375rem]',
        icon: 'size-11',
      },
    },
    // Um link no meio do texto não tem corpo de botão.
    compoundVariants: [{ variant: 'link', class: 'h-auto px-0' }],
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
