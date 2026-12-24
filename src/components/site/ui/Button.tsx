import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/site/cn';

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'light' | 'outline-light';
type Size = 'md' | 'lg' | 'sm';

export const buttonBase =
  'group/btn relative inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-[0.625rem] font-bold tracking-[-0.01em] transition-[background-color,color,border-color,box-shadow,transform] duration-200 ease-out active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50';

export const buttonVariants: Record<Variant, string> = {
  primary: 'bg-azure text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_24px_-12px_rgba(53,106,230,0.75)] hover:bg-azure-deep',
  accent: 'bg-deep-900 text-white hover:bg-deep-700',
  secondary: 'border border-line-strong bg-white text-deep-900 hover:border-deep-900',
  ghost: 'text-deep-900 hover:bg-deep-900/[0.05]',
  light: 'bg-white text-deep-900 hover:bg-ice',
  'outline-light': 'border border-white/30 text-white hover:border-white hover:bg-white/[0.08]',
};

export const buttonSizes: Record<Size, string> = {
  sm: 'h-10 px-4 text-sm',
  md: 'h-11 px-5 text-[0.9375rem]',
  lg: 'h-[3.25rem] px-6 text-base',
};

type Props = {
  href: string;
  children: React.ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
  arrow?: boolean;
  external?: boolean;
  'aria-label'?: string;
};

export function ButtonLink({ href, children, variant = 'primary', size = 'md', className, arrow = false, external = false, ...rest }: Props) {
  const cls = cn(buttonBase, buttonVariants[variant], buttonSizes[size], className);
  const icon = external ? (
    <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5" aria-hidden="true" />
  ) : arrow ? (
    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-1" aria-hidden="true" />
  ) : null;
  if (external) {
    return (
      <a href={href} className={cls} {...rest}>
        {children}
        {icon}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} {...rest}>
      {children}
      {icon}
    </Link>
  );
}

/** Text link with a rule that redraws itself on hover. */
export function TextLink({ href, children, className, dark = false }: { href: string; children: React.ReactNode; className?: string; dark?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        'group/link inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-bold tracking-[-0.01em] transition-colors',
        dark ? 'text-ice hover:text-white' : 'text-azure-deep hover:text-deep-900',
        className,
      )}
    >
      <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_1px] bg-[position:0_100%] bg-no-repeat pb-0.5 transition-[background-size] duration-300 ease-smooth group-hover/link:bg-[length:0%_1px]">{children}</span>
      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/link:translate-x-1" aria-hidden="true" />
    </Link>
  );
}
