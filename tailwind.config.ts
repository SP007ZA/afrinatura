import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx,mdx}', './components/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: 'rgb(var(--brand) / <alpha-value>)',
          dark:    'rgb(var(--brand-dark) / <alpha-value>)',
          light:   'rgb(var(--brand-light) / <alpha-value>)',
          soft:    'rgb(var(--brand-soft) / <alpha-value>)',
        },
        gold: {
          DEFAULT: 'rgb(var(--gold) / <alpha-value>)',
          light:   'rgb(var(--gold-light) / <alpha-value>)',
          dark:    'rgb(var(--gold-dark) / <alpha-value>)',
        },
        surface:  'rgb(var(--surface) / <alpha-value>)',
        ink:      'rgb(var(--text) / <alpha-value>)',
        background: 'rgb(var(--background) / <alpha-value>)',
      },
      fontFamily: {
        serif: ['var(--font-fraunces)', 'Georgia', 'serif'],
        sans:  ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      animation: {
        marquee: 'marquee 40s linear infinite',
        leaf:    'leafFloat 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;