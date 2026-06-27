/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'dm-black':        '#1A1A1A',
        'dm-black-soft':   '#2A2A2A',
        'dm-black-light':  '#3A3A3A',
        'dm-yellow':       '#F5A623',
        'dm-yellow-dark':  '#D4891C',
        'dm-yellow-light': '#FDE68A',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
