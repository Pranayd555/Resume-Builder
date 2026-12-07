/** @type {import('tailwindcss').Config} */
// Design tokens live in src/styles/tokens.css; this file maps them to
// Tailwind names. Rules for using them: docs/DESIGN.md.
const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: token('canvas'),
        surface: token('surface'),
        raised: token('raised'),
        line: { DEFAULT: token('line'), strong: token('line-strong') },
        ink: { DEFAULT: token('ink'), 2: token('ink-2'), 3: token('ink-3') },
        accent: {
          DEFAULT: token('accent'),
          hover: token('accent-hover'),
          soft: token('accent-soft'),
          fg: token('on-accent')
        },
        success: { DEFAULT: token('success'), soft: token('success-soft') },
        warning: { DEFAULT: token('warning'), soft: token('warning-soft') },
        danger: { DEFAULT: token('danger'), soft: token('danger-soft') },
        mark: token('mark')
      },
      fontFamily: {
        sans: ['"Instrument Sans"', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
        display: ['Newsreader', 'Georgia', '"Times New Roman"', 'serif']
      },
      borderRadius: {
        control: '8px',
        card: '12px',
        panel: '16px'
      },
      boxShadow: {
        card: '0 1px 2px rgb(var(--shadow-color) / 0.05)',
        pop: '0 12px 32px -12px rgb(var(--shadow-color) / 0.25), 0 2px 6px rgb(var(--shadow-color) / 0.06)'
      },
      transitionTimingFunction: {
        out: 'var(--ease-out)'
      },
      maxWidth: {
        page: '72rem'
      }
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
}
