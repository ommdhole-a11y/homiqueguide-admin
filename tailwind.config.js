/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#4F46E5',
          hover: '#4338CA',
          light: '#EEF2FF',
          deep: '#3730A3',
        },
        secondary: {
          DEFAULT: '#7C3AED',
          light: '#F5F3FF',
        },
        heading: '#0F172A',
        body: '#475569',
        muted: '#64748B',
        success: '#16A36A',
        warning: '#E9A23B',
        danger: '#DC4C4C',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.06)',
        modal: '0 25px 50px -12px rgb(0 0 0 / 0.25)',
      },
    },
  },
  plugins: [],
};
