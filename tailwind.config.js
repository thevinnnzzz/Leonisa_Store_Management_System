/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./*.php",
    "./includes/**/*.php",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: '#4f46e5',
        'primary-hover': '#4338ca',
        'bg-light': '#f9fafb',
        'bg-dark': '#030712',
        'card-light': '#ffffff',
        'card-dark': '#1f2937',
        'text-light': '#1f2937',
        'text-dark': '#f9fafb',
        'border-light': '#f1f5f9',
        'border-dark': '#374151',
      },
    },
  },
  plugins: [],
}
