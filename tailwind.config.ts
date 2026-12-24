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
        // Navy type on soft white. Electric blue is for actions and the
        // portfolio itself; teal marks the point where everything meets.
        // `aqua` is a graphic colour: use `aqua-deep` for teal text.
        deep: { 950: '#0B1422', 900: '#101B2D', 800: '#152B46', 700: '#1F3C60', 600: '#3A5578' },
        azure: { DEFAULT: '#356AE6', deep: '#2450BD', soft: '#E4ECFD' },
        aqua: { DEFAULT: '#23B6A5', deep: '#0C7569', soft: '#DFF4F1' },
        ice: '#A9C2FA',
        mist: '#EEF2F8',
        paper: '#F8FAFC',
        sand: '#E8EDF4',
        copy: '#303B4D',
        muted: { DEFAULT: '#566277', soft: '#667387', dark: '#A9B5C7' },
        line: { DEFAULT: '#E1E7EF', strong: '#C6D0DD', dark: 'rgba(255,255,255,0.14)' },
        emerald: { DEFAULT: '#12907F', deep: '#0C7569', bright: '#3FD0BF', soft: '#DFF4F1' },
        loss: { DEFAULT: '#A94A1B', soft: '#F8ECE1' },
        // Checked for colour-blind separation; teal and ochre sit just under
        // 3:1 on white, so charts using them label their values directly.
        chart: { 1: '#356AE6', 2: '#1BA896', 3: '#C98A1B', 4: '#0E5C8C', ctx: '#A3B0C3' },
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
        display: ['var(--font-display, var(--font-sans))'],
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
      borderRadius: {
        card: '16px',
        sm: 'var(--radius-sm)',
        DEFAULT: 'var(--radius)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
      },
      maxWidth: { site: '80rem', measure: '38rem' },
      boxShadow: {
        hair: '0 0 0 1px rgba(16,27,45,0.06)',
        card: '0 1px 2px rgba(16,27,45,0.04), 0 12px 32px -16px rgba(16,27,45,0.14)',
        float: '0 1px 2px rgba(16,27,45,0.05), 0 16px 32px -16px rgba(16,27,45,0.16), 0 48px 96px -40px rgba(16,27,45,0.32)',
        xs: 'var(--shadow-xs)',
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        xl: 'var(--shadow-xl)',
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
        'display-xl': ['clamp(2.625rem, 5.6vw, 5.125rem)', { lineHeight: '1.02', letterSpacing: '-0.045em' }],
        'display-lg': ['clamp(2.125rem, 4.4vw, 3.875rem)', { lineHeight: '1.06', letterSpacing: '-0.04em' }],
        'display-md': ['clamp(1.75rem, 2.9vw, 2.5rem)', { lineHeight: '1.14', letterSpacing: '-0.035em' }],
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
