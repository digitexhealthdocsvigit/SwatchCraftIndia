/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./App.tsx",
    "./index.tsx",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./hooks/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        charcoal: '#1A1A1A',
        softgray: '#F8F9FA',
        navy: {
          DEFAULT: '#1e3a5f',
          light: '#2a4d7d',
          dark: '#142740',
        },
        gold: {
          DEFAULT: '#846942',
          light: '#E5C98B',
          dark: '#6E5533',
        },
        teal: {
          DEFAULT: '#0d7377',
          light: '#149297',
          dark: '#084b4e',
        }
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        }
      },
      animation: {
        fadeIn: 'fadeIn 0.3s ease-out forwards',
      }
    },
  },
  plugins: [],
};
