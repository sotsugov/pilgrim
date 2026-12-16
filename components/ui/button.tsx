import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

type ButtonProps = ComponentProps<'button'> & { size?: 'lg' };

export function Button({ className, size, ...props }: ButtonProps) {
  return (
    <button
      data-slot="button"
      className={cn(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[color,box-shadow] disabled:pointer-events-none disabled:opacity-50 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] hover:cursor-pointer',
        'border border-input bg-background shadow-xs hover:bg-accent hover:text-accent-foreground',
        size === 'lg' ? 'h-10 px-6' : 'h-9 px-4 py-2',
        className,
      )}
      {...props}
    />
  );
}
