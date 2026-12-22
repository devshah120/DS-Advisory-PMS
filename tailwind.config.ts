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
        // Light ground, navy text, two printing inks: aqua for the Indian book,
        // blue for the US book. Green and rust are reserved for gains and losses.
        deep: { 950: '#0B1B36', 900: '#12284C', 800: '#1B3763', 700: '#264A80', 600: '#3D629B' },
        azure: { DEFAULT: '#1F5FBF', soft: '#D9E7FC' },
        aqua: { DEFAULT: '#0B7285', soft: '#D2EEF2' },
        ice: '#A9CCF7',
        mist: '#E8F1FC',
        paper: '#F5F8FC',
        sand: '#E9EFF7',
        copy: '#1D2A3D',
        muted: { DEFAULT: '#52617A', soft: '#66758A', dark: '#B8C7DC' },
        line: { DEFAULT: '#DDE5EF', strong: '#BECBDC', dark: 'rgba(255,255,255,0.14)' },
        emerald: { DEFAULT: '#16866A', deep: '#0F6B54', bright: '#3CC39D', soft: '#E3F1EC' },
        loss: { DEFAULT: '#B4501E', soft: '#F8ECE1' },
        chart: { 1: '#0B7285', 2: '#1F5FBF', 3: '#D08A2E', 4: '#7C8798', ctx: '#A7B1BF' },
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
        display: ['var(--font-archivo)', 'Archivo', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
      borderRadius: {
        card: '6px',
        sm: 'var(--radius-sm)',
        DEFAULT: 'var(--radius)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
      },
      maxWidth: { site: '78rem', measure: '40rem' },
      boxShadow: {
        hair: '0 0 0 1px rgba(18,40,76,0.06)',
        card: '0 1px 2px rgba(18,40,76,0.04), 0 8px 24px -12px rgba(18,40,76,0.12)',
        float: '0 2px 4px rgba(18,40,76,0.04), 0 24px 64px -24px rgba(18,40,76,0.28)',
        xs: 'var(--shadow-xs)',
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        xl: 'var(--shadow-xl)',
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
        'display-xl': ['clamp(2.5rem, 6vw, 5.5rem)', { lineHeight: '0.98', letterSpacing: '-0.035em' }],
        'display-lg': ['clamp(2.15rem, 4.7vw, 4.25rem)', { lineHeight: '1.02', letterSpacing: '-0.03em' }],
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
