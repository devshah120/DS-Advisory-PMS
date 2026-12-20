import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // ── Marketing site (src/app/(site)) ─────────────────────────────────
        // Fixed hex, not CSS variables, so opacity modifiers (text-copy/80)
        // compile. `emerald` deep-merges with Tailwind's default scale.
        navy: { 950: '#0B1422', 900: '#101B2D', 800: '#192A40', 700: '#243A55', 600: '#34506F' },
        paper: '#F7F6F2',
        sand: '#EFEDE6',
        copy: '#202B38',
        muted: { DEFAULT: '#5F6A78', soft: '#778291', dark: '#A9B4C2' },
        line: { DEFAULT: '#E7E6E0', strong: '#D6D4CB', dark: 'rgba(255,255,255,0.10)' },
        emerald: { DEFAULT: '#16866A', deep: '#0F6B54', bright: '#3CC39D', soft: '#E3F1EC' },
        loss: { DEFAULT: '#B4413C', soft: '#F6E7E5' },
        chart: { 1: '#2F64A8', 2: '#16866A', 3: '#D08A2E', 4: '#A0559A', ctx: '#A8ADB5' },
        // ── Application ─────────────────────────────────────────────────────
        app: 'var(--bg-app)',
        subtle: 'var(--bg-subtle)',
        surface: {
          DEFAULT: 'var(--surface)',
          2: 'var(--surface-2)',
          3: 'var(--surface-3)',
        },
        border: {
          DEFAULT: 'var(--border)',
          strong: 'var(--border-strong)',
        },
        ink: {
          DEFAULT: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          tertiary: 'var(--text-tertiary)',
        },
        brand: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          active: 'var(--primary-active)',
          soft: 'var(--primary-soft)',
        },
        success: {
          DEFAULT: 'var(--success)',
          soft: 'var(--success-soft)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          soft: 'var(--warning-soft)',
        },
        danger: {
          DEFAULT: 'var(--danger)',
          soft: 'var(--danger-soft)',
        },
        info: {
          DEFAULT: 'var(--info)',
          soft: 'var(--info-soft)',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Manrope', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
      borderRadius: {
        card: '14px',
        sm: 'var(--radius-sm)',
        DEFAULT: 'var(--radius)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
      },
      maxWidth: { site: '78rem', measure: '40rem' },
      boxShadow: {
        hair: '0 0 0 1px rgba(16,27,45,0.06)',
        card: '0 1px 2px rgba(16,27,45,0.04), 0 8px 24px -12px rgba(16,27,45,0.12)',
        float: '0 2px 4px rgba(16,27,45,0.04), 0 24px 64px -24px rgba(16,27,45,0.28)',
        xs: 'var(--shadow-xs)',
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        xl: 'var(--shadow-xl)',
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
        'display-xl': ['clamp(2.75rem, 6.2vw, 5.25rem)', { lineHeight: '1.02', letterSpacing: '-0.035em' }],
        'display-lg': ['clamp(2.25rem, 4.6vw, 3.75rem)', { lineHeight: '1.06', letterSpacing: '-0.03em' }],
        'display-md': ['clamp(1.75rem, 3.2vw, 2.625rem)', { lineHeight: '1.12', letterSpacing: '-0.025em' }],
      },
      letterSpacing: {
        tightest: '-0.03em',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        'pulse-dot': { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.35' } },
        'accordion-down': {
          from: { height: '0', opacity: '0' },
          to: { height: 'var(--radix-accordion-content-height)', opacity: '1' },
        },
      },
      animation: { 'pulse-dot': 'pulse-dot 2.4s ease-in-out infinite' },
    },
  },
  plugins: [],
};

export default config;
