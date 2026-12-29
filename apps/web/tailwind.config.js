/** @type {import('tailwindcss').Config} */
// Tema único do ForgeLex (V7): toda cor, fonte e sombra aponta para variáveis `--fl-*` em `src/index.css`.
// Os tons legados (ivory, cognac, champagne, stone) foram removidos na V7; nenhuma tela escreve cor literal.
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        amber: {
          50: 'rgb(var(--fl-amber-50) / <alpha-value>)',
          100: 'rgb(var(--fl-amber-100) / <alpha-value>)',
          200: 'rgb(var(--fl-amber-200) / <alpha-value>)',
          300: 'rgb(var(--fl-amber-300) / <alpha-value>)',
          600: 'rgb(var(--fl-amber-600) / <alpha-value>)',
          700: 'rgb(var(--fl-amber-700) / <alpha-value>)',
          800: 'rgb(var(--fl-amber-800) / <alpha-value>)',
          900: 'rgb(var(--fl-amber-900) / <alpha-value>)',
        },
        emerald: {
          50: 'rgb(var(--fl-emerald-50) / <alpha-value>)',
          200: 'rgb(var(--fl-emerald-200) / <alpha-value>)',
          300: 'rgb(var(--fl-emerald-300) / <alpha-value>)',
          600: 'rgb(var(--fl-emerald-600) / <alpha-value>)',
          700: 'rgb(var(--fl-emerald-700) / <alpha-value>)',
          800: 'rgb(var(--fl-emerald-800) / <alpha-value>)',
        },
        canvas: 'rgb(var(--fl-canvas) / <alpha-value>)',
        'canvas-deep': 'rgb(var(--fl-canvas-deep) / <alpha-value>)',
        surface: 'rgb(var(--fl-surface) / <alpha-value>)',
        'surface-muted': 'rgb(var(--fl-surface-muted) / <alpha-value>)',
        line: 'rgb(var(--fl-line) / 0.22)',
        'line-faint': 'rgb(var(--fl-line) / 0.12)',
        'line-subtle': 'rgb(var(--fl-line-subtle) / <alpha-value>)',
        'line-muted': 'rgb(var(--fl-line-muted) / <alpha-value>)',
        'line-control': 'rgb(var(--fl-line-control) / <alpha-value>)',
        ink: 'rgb(var(--fl-ink) / <alpha-value>)',
        'ink-soft': 'rgb(var(--fl-ink-soft) / <alpha-value>)',
        muted: 'rgb(var(--fl-muted) / <alpha-value>)',
        subtle: 'rgb(var(--fl-subtle) / <alpha-value>)',
        accent: 'rgb(var(--fl-accent) / <alpha-value>)',
        'accent-strong': 'rgb(var(--fl-accent-strong) / <alpha-value>)',
        'accent-soft': 'rgb(var(--fl-accent-soft) / <alpha-value>)',
        'accent-tint': 'rgb(var(--fl-accent-tint) / <alpha-value>)',
        'accent-line': 'rgb(var(--fl-accent-line) / <alpha-value>)',
        'ok-tint': 'rgb(var(--fl-ok-tint) / <alpha-value>)',
        ok: 'rgb(var(--fl-ok) / <alpha-value>)',
        warn: 'rgb(var(--fl-warn) / <alpha-value>)',
        danger: 'rgb(var(--fl-danger) / <alpha-value>)',
      },
      fontFamily: {
        serif: ['var(--fl-font-serif)'],
        sans: ['var(--fl-font-sans)'],
      },
      boxShadow: {
        card: '0 2px 12px rgb(var(--fl-accent) / 0.05), 0 1px 3px rgba(0, 0, 0, 0.02)',
        'card-hover': '0 8px 24px rgb(var(--fl-accent) / 0.09), 0 2px 6px rgba(0, 0, 0, 0.03)',
      },
    },
  },
  plugins: [],
};
