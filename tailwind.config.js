/** @type {import('tailwindcss').Config} */

// Every colour resolves to a CSS custom property defined in src/index.css.
// Semantic names (shell, panel, ink, signal…) are the system. The legacy
// palette names (slate, cyan, violet, crimson…) are remapped onto the same
// tokens so older components inherit the Observatory look without drift.
const v = name => `rgb(var(--${name}) / <alpha-value>)`

// Neutral ramp tuned for text-on-dark: legacy code uses slate-500…700 as
// *text*, so those steps stay legible instead of disappearing.
const neutral = {
  50: v('ink-1'),
  100: v('ink-1'),
  200: v('ink-1'),
  300: v('ink-2'),
  400: v('ink-2'),
  500: v('ink-3'),
  600: v('ink-3'),
  700: v('ink-4'),
  800: v('ink-4'),
  900: v('card'),
  950: v('panel'),
}

const ramp = name => ({
  50: v(`${name}-hi`),
  100: v(`${name}-hi`),
  200: v(`${name}-hi`),
  300: v(`${name}-hi`),
  400: v(name),
  500: v(name),
  600: v(name),
  700: v(`${name}-lo`),
  800: v(`${name}-lo`),
  900: v(`${name}-lo`),
  950: v(`${name}-lo`),
})

const signal = ramp('signal')
const nominal = ramp('nominal')
const attention = ramp('attention')
const fault = ramp('fault')

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        shell: v('shell'),
        panel: v('panel'),
        card: v('card'),
        raise: v('raise'),
        float: v('float'),
        ink: { DEFAULT: v('ink-1'), 2: v('ink-2'), 3: v('ink-3'), 4: v('ink-4') },
        signal: { DEFAULT: v('signal'), hi: v('signal-hi'), lo: v('signal-lo') },
        nominal: { DEFAULT: v('nominal'), hi: v('nominal-hi'), lo: v('nominal-lo') },
        attention: { DEFAULT: v('attention'), hi: v('attention-hi'), lo: v('attention-lo') },
        fault: { DEFAULT: v('fault'), hi: v('fault-hi'), lo: v('fault-lo') },

        // Legacy palette → Observatory tokens
        slate: neutral, gray: neutral, zinc: neutral, neutral, stone: neutral,
        cyan: signal, sky: signal, blue: signal, indigo: signal, violet: signal, purple: signal,
        emerald: nominal, green: nominal, teal: nominal, lime: nominal,
        amber: attention, yellow: attention, orange: attention,
        crimson: fault, red: fault, rose: fault, pink: fault,
      },
      borderColor: {
        DEFAULT: 'rgb(255 255 255 / 0.07)',
      },
      fontFamily: {
        sans: ['"Geist Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono Variable"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        xl: '10px',
        '2xl': '12px',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.23, 1, 0.32, 1)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 3s linear infinite',
      },
    },
  },
  plugins: [],
}
