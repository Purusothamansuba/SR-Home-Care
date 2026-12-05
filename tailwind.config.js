/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        sandal: {
          DEFAULT: '#E8D5B5',
          light: '#F3E8D4',
          dark: '#D4BC94',
        },
        orange: {
          DEFAULT: '#F47B35',
          hover: '#DC6522',
          light: '#FDECE1',
        },
        cream: {
          DEFAULT: '#FFF9F0',
          dark: '#F7EFE2',
        },
        charcoal: {
          DEFAULT: '#39342F',
          light: '#4F4943',
        },
        'muted-brown': {
          DEFAULT: '#817568',
          light: '#A19588',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Tamil"', 'system-ui', 'sans-serif'],
        tamil: ['"Noto Sans Tamil"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 10px rgba(57, 52, 47, 0.06)',
        card: '0 4px 16px rgba(57, 52, 47, 0.07)',
      },
    },
  },
  plugins: [],
}
