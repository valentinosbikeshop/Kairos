import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Theme tokens backed by RGB channel CSS variables (default: Obsidian & Imperial Gold)
        background: 'rgb(var(--k-bg) / <alpha-value>)',
        surface: 'rgb(var(--k-surface) / <alpha-value>)',
        elevated: 'rgb(var(--k-elevated) / <alpha-value>)',
        stoneborder: 'rgb(var(--k-border) / <alpha-value>)',
        brand: {
          DEFAULT: 'rgb(var(--k-brand) / <alpha-value>)',
          muted: 'rgb(var(--k-brand-muted) / <alpha-value>)',
          subtle: 'rgb(var(--k-brand-subtle) / <alpha-value>)',
        },
        gothic: {
          DEFAULT: 'rgb(var(--k-gothic) / <alpha-value>)',
          muted: 'rgb(var(--k-gothic-muted) / <alpha-value>)',
          crimson: 'rgb(var(--k-crimson) / <alpha-value>)',
        },
        mode: {
          hypertrophy: 'rgb(var(--k-mode-hypertrophy) / <alpha-value>)',
          strength: 'rgb(var(--k-mode-strength) / <alpha-value>)',
          calisthenics: 'rgb(var(--k-mode-calisthenics) / <alpha-value>)',
          hyrox: 'rgb(var(--k-mode-hyrox) / <alpha-value>)',
          cardio: 'rgb(var(--k-mode-cardio) / <alpha-value>)',
        },
        status: {
          advance: 'rgb(var(--k-status-advance) / <alpha-value>)',
          regress: 'rgb(var(--k-status-regress) / <alpha-value>)',
        },
      },
      fontFamily: {
        gothic: ['var(--font-gothic)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      transitionTimingFunction: {
        kairos: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 240ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
      },
    },
  },
  plugins: [],
};

export default config;
