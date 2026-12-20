import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/site/cn';

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'light' | 'outline-light';
type Size = 'md' | 'lg' | 'sm';

const base =
  'group inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-[background-color,color,border-color,box-shadow,transform] duration-200 ease-out active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50';

const variants: Record<Variant, string> = {
  primary: 'bg-navy-900 text-white hover:bg-navy-700 shadow-[0_1px_0_rgba(255,255,255,0.08)_inset,0_8px_20px_-10px_rgba(16,27,45,0.6)]',
  accent: 'bg-emerald text-white hover:bg-emerald-deep shadow-[0_8px_20px_-10px_rgba(22,134,106,0.7)]',
  secondary: 'border border-line-strong bg-white/70 text-navy-900 hover:border-navy-900/40 hover:bg-white',
  ghost: 'text-navy-900 hover:bg-navy-900/[0.05]',
  light: 'bg-white text-navy-900 hover:bg-paper',
  'outline-light': 'border border-white/20 text-white hover:border-white/50 hover:bg-white/[0.06]',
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
        dark ? 'text-emerald-bright hover:text-white' : 'text-emerald-deep hover:text-navy-900',
        className,
      )}
    >
      {children}
      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}
