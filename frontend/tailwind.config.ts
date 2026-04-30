import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#080d1a',
          900: '#0b1120',
          800: '#1F3964',
          700: '#2a4d82',
          600: '#3860a0',
        },
        accent: '#D9E2F3',
        orange: '#C05000',
        green: {
          500: '#10b981',
          600: '#059669',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      }
    }
  },
  plugins: []
} satisfies Config
