/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkBg: '#090b11',
        darkPanel: '#111827',
        darkCard: '#1f2937',
        accentBlue: '#2563eb'
      }
    },
  },
  plugins: [],
}
