import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/site/cn';

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'light' | 'outline-light';
type Size = 'md' | 'lg' | 'sm';

const base =
  'group inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[3px] font-semibold transition-[background-color,color,border-color,box-shadow,transform] duration-200 ease-out active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50';

const variants: Record<Variant, string> = {
  primary: 'bg-deep-900 text-white hover:bg-azure',
  accent: 'bg-azure text-white hover:bg-deep-800',
  secondary: 'border border-deep-900/30 text-deep-900 hover:border-deep-900 hover:bg-deep-900 hover:text-white',
  ghost: 'text-deep-900 hover:bg-deep-900/[0.05]',
  light: 'bg-ice text-deep-900 hover:bg-white',
  'outline-light': 'border border-white/35 text-white hover:border-white hover:bg-white hover:text-deep-900',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[0.8125rem]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-[0.9375rem]',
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
  const cls = cn(base, variants[variant], sizes[size], className);
  const icon = external ? (
    <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
  ) : arrow ? (
    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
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

export function TextLink({ href, children, className, dark = false }: { href: string; children: React.ReactNode; className?: string; dark?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        'group inline-flex items-center gap-1.5 text-sm font-semibold transition-colors',
        dark ? 'text-ice hover:text-white' : 'text-azure hover:text-deep-900',
        className,
      )}
    >
      {children}
      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}
