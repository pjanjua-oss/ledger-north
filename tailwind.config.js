/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/index.html', './src/renderer/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0faf3',
          100: '#daf3e1',
          200: '#b3e6c3',
          300: '#82d29e',
          400: '#4fb877',
          500: '#2f9d5c',
          600: '#217d48',
          700: '#1c633c',
          800: '#194f33',
          900: '#15422b',
        },
        gold: {
          50: '#fdf8ec',
          100: '#f9edc9',
          200: '#f2da93',
          300: '#e9c25c',
          400: '#dfa931',
          500: '#c98f1f',
          600: '#a86f18',
          700: '#875417',
          800: '#6f4319',
          900: '#5e3818',
        },
      },
    },
  },
  plugins: [],
};
