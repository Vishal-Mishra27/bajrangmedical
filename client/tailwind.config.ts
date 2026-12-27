import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: 'rgb(var(--color-ink) / <alpha-value>)',
        pine: 'rgb(var(--color-pine) / <alpha-value>)',
        mint: 'rgb(var(--color-mint) / <alpha-value>)',
        paper: 'rgb(var(--color-paper) / <alpha-value>)',
        brass: 'rgb(var(--color-brass) / <alpha-value>)',
        danger: 'rgb(var(--color-danger) / <alpha-value>)',
        callout: 'rgb(var(--color-callout) / <alpha-value>)',
        'error-soft': 'rgb(var(--color-error-soft) / <alpha-value>)',
        muted: 'rgb(var(--color-muted) / <alpha-value>)',
      },
      fontFamily: {
        heading: ['Sora', 'system-ui', 'sans-serif'],
        body: ['Manrope', 'system-ui', 'sans-serif'],
        hindi: ['"Noto Sans Devanagari"', 'sans-serif'],
      },
      fontSize: {
        sm: ['14px', { lineHeight: '1.5' }],
        base: ['16px', { lineHeight: '1.6' }],
        lg: ['18px', { lineHeight: '1.5' }],
        xl: ['24px', { lineHeight: '1.3' }],
        '2xl': ['32px', { lineHeight: '1.2' }],
        '3xl': ['48px', { lineHeight: '1.1' }],
      },
      maxWidth: {
        '6xl': '1152px',
      },
      borderRadius: {
        input: '10px',
        card: '16px',
      },
      boxShadow: {
        float: '0 12px 32px -8px rgb(var(--color-ink) / 0.14), 0 2px 8px -2px rgb(var(--color-ink) / 0.06)',
      },
    },
  },
  plugins: [],
} satisfies Config;
