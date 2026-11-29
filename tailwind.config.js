/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#10130f',
        panel: '#191e18',
        lime: '#d5f36a',
        muted: '#899184',
      },
      boxShadow: {
        glow: '0 0 35px rgba(213, 243, 106, .16)',
      },
    },
  },
  plugins: [],
}
