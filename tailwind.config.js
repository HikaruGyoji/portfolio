/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { night: '#070b18', mist: '#c3cde2', aurora: '#5eead4', violet: '#c4b5fd' },
      fontFamily: { sans: ['Jost', '"Zen Kaku Gothic New"', '"Hiragino Sans"', '"Noto Sans JP"', 'system-ui', 'sans-serif'] },
      minHeight: { svh: '100svh' },
      height: { lvh: '100lvh' },
    },
  },
  plugins: [],
};
